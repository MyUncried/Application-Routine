# 2026-12-27 — GRILLE-CRENEAUX-INVARIANTS

## Identifiant et objectif

Mission `GRILLE-CRENEAUX-INVARIANTS` : faire respecter, après toute opération sur la grille « Séances par créneau » de l'écran Planifier, les trois règles demandées par Hermann (recette du 27/12/2026).

Constat de Hermann, cité tel quel :

> « Planifier une séance, deux séances A et B, A tout le temps, B uniquement sur le premier créneau, on supprime A de la planification : B reste avec deux créneau dont un pas utilisé (une fois sur deux). Ca ne doit pas arriver. Il faut alors respecter :
> * il y a toujours au minimum deux créneaux
> * un créneau a au moins un cercle actif parmi les séances
> * si une séance reste seule elle a toujours deux créneau pleins. »

Classe B (évolution validée par une demande explicite de Hermann).

## Branche et commit de départ

- Branche : `fix/grille-creneaux-invariants` (worktree `C:\Dev\KODJO-GRILLE`).
- Base : `origin/integration/fortime-programmes-20261211` au commit `33f79c123`.

## Périmètre

- **Demandé** : normalisation de la grille après le retrait ou l'ajout de séances, la suppression d'un créneau, le changement du nombre de créneaux et le décochage d'un cercle ; minimum de deux créneaux ; aucun créneau vide ; une séance seule a tous ses créneaux pleins ; aucune migration en base ; patch documentaire préparé.
- **Traité** : tout ce qui précède. Le décochage n'a pas été modifié : il est déjà refusé quand il viderait un créneau (voir Constats).

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** (vérifié inchangé) : `togglePoint`, `canRemovePoint`, `gridIssues`, `gridFromEntries`, `entriesWithGrid`, `frequencyOfRow`, `rowMention`, la fréquence « x fois sur n » (n = cycle, positions = colonnes pointées), le moteur des occurrences, `occurrenceDraft.ts` (modification d'une seule occurrence), `PlanningScreen.tsx` (aucune ligne modifiée), l'éditeur de programme, l'affichage de la grille et les autres lignes de la planification.
- **CHANGE** : `planningGrid.ts` (nouvelle fonction `normalizedGrid` et constante `MIN_CYCLE` ; `withCycle` et `withoutColumn` l'appliquent ; le minimum de `withCycle` passe de 1 à 2) ; `planningDraft.ts` (`withSelection` normalise la grille).
- **FORBIDDEN** (respecté) : migration en base, réécriture à l'ouverture, modification de l'éditeur de programme, merge, push.

## Analyse historique

- `a22f9f71b` (18/11/2026, CE-UI-12) introduit la grille. `withSelection` garde telles quelles les lignes des séances restantes. Aucune normalisation : un créneau qui n'était pointé que par une séance retirée reste vide. `gridIssues` renvoie alors `EMPTY_SLOT` et bloque l'enregistrement, sans aucun message. Introduction du défaut : **démontrée** (lecture du code à ce commit).
- `d8938bc8a` (27/12/2026, D-725) fait partir les nouvelles planifications de deux créneaux. Le cas de Hermann devient donc courant : avant, il n'y avait qu'un créneau au départ. Contribution à la **détection** : plausible. Ce commit n'introduit pas le défaut.
- Aucune optimisation de performance n'est en cause.

## Constats

1. **Retrait d'une séance (cas de Hermann)** : B restait `[#1 pointé, #2 vide]`. Le créneau #2 était vide et l'enregistrement était bloqué par `EMPTY_SLOT`, sans explication. Corrigé : B est pointée en #1 et en #2, avec 2 créneaux, et s'enregistre `{ x: 2, n: 2, positions: [1, 2] }`.
2. **Suppression d'un créneau** : elle était déjà impossible pour #1 et #2 (`withoutColumn` refuse `column < 2`). Avec deux créneaux, aucun menu n'est donc proposé. Aucun changement de geste.
3. **Valeur minimale** : `withCycle` acceptait 1. Il accepte désormais 2 au minimum. Une **nouvelle** planification a déjà deux créneaux (D-725). Une planification **enregistrée** avec un seul créneau (« à chaque fois », n = 1) s'ouvre toujours avec **une colonne** (`draftFromRoutine` → `gridFromEntries`). Elle ne passe à deux colonnes qu'à la première modification de la grille. Écart signalé, affichage non modifié.
4. **Décochage du dernier cercle d'un créneau** : `togglePoint` le refuse déjà (grille inchangée), tout comme le retrait du dernier point d'une ligne. `gridIssues` signale `EMPTY_SLOT` comme bloquant, sans message. Le comportement est conforme à la règle, aucun geste n'a été changé. Une séance seule ne peut donc retirer aucun point.
5. **RM-263, cycle enregistré de plus de 7 créneaux** : toucher #4 ramène le cycle à 4. Si les colonnes 3 et 4 sont vides, elles sont maintenant retirées, et il reste 2 créneaux enregistrables. Avant, elles restaient vides et Hermann devait les pointer. Le test d'intégration a été mis à jour et annoté `[… — remplacé]`.
6. **Ouverture d'une planification existante non conforme** : rien n'est réécrit, ni en base ni à l'ouverture. La grille s'affiche telle qu'enregistrée. Si un créneau est vide (cas possible quand une séance supprimée du catalogue est masquée), l'enregistrement reste bloqué par `EMPTY_SLOT`. La grille est normalisée dès la première opération : « Changer », ajout ou suppression d'un créneau. Le simple toucher d'un point ne normalise pas (voir « À clarifier »).

## Ordre de la normalisation (`normalizedGrid`)

1. Une séance restée sans point est jouée dans tous les créneaux (RM-260, règle existante).
2. Un créneau sans point est retiré tant qu'il reste au moins deux créneaux.
3. Un créneau vide dont le retrait ferait passer sous deux créneaux est gardé, et toutes les séances y sont jouées. C'est une **déduction**, à confirmer.
4. Une séance seule est jouée dans tous ses créneaux.
5. Le cycle compte au moins deux créneaux : les créneaux ajoutés sont pointés pour toutes les séances.

Elle est appliquée par `withSelection` (« Changer »), `withCycle` (« + Ajouter un créneau » et réduction RM-263) et `withoutColumn` (« Supprimer le créneau »).

## À clarifier

1. **Déduction du point 3** : quand un créneau vide ne peut pas être retiré (il n'en resterait qu'un), toutes les séances y sont jouées. Exemple : A et B en #1 seulement, C seule en #2, retrait de C → A et B sont jouées en #1 et en #2. À confirmer.
2. **Planification enregistrée avec un seul créneau** : elle s'ouvre avec une colonne. Faut-il afficher deux colonnes dès l'ouverture, sans rien enregistrer ? Affichage non modifié en attendant.
3. **Séances archivées (D-718)** : elles restent dans la grille du brouillon sans être affichées, et la normalisation les compte. Un créneau pointé seulement par une séance archivée n'est donc pas « vide » pour la normalisation. En revanche, `gridIssues` (lignes affichées) le juge vide et bloque l'enregistrement. Ce cas existait déjà et n'a pas été traité.
4. **Créneau vide à l'ouverture** (séance supprimée du catalogue, ou grille enregistrée non conforme) : l'enregistrement est bloqué sans message (`EMPTY_SLOT`), et toucher un point ne normalise pas. Normaliser aussi à cet endroit forcerait à réaligner des lignes masquées de longueurs différentes. Écart signalé.
5. **RM-263** : réduire un cycle de plus de 7 en touchant #k peut aboutir à moins de k créneaux, parce que les créneaux vides sont retirés. Conforme à la règle « un créneau a au moins un cercle actif », mais à confirmer.

## Documentation (classe B)

Le patch est préparé, **non appliqué** : `_bmad-output/GRILLE-CRENEAUX-INVARIANTS/integration-documentaire-registre.apres-D725-grille.patch`.

- Il ajoute au chapitre 07 la décision **D-727**, qui reprend la citation de Hermann. Le numéro suit D-726, le plus haut numéro des patchs en attente (`AFFICHAGE-EN-UN-TEMPS`).
- Au chapitre 07, il annote comme remplacée la mention « cycle de 1 à 7 » de D-725.
- Au chapitre 10, il annote RM-253 (remplacé), RM-254 (précisé), RM-260 (complété), RM-262 (remplacé pour les grilles modifiées) et RM-263 (complété).
- CE-UI-12 (chapitre 13) : aucune formulation contraire n'a été trouvée, rien n'est touché.
- Le patch **s'applique après** celui de D-725 (`_bmad-output/PLANIFIER-GRILLE-CRENEAUX/integration-documentaire-registre.patch`), qui touche les mêmes lignes RM-253 et RM-260.
- Vérification sur un index temporaire : `read-tree origin/docs/programmes-paliers-reconciliation-20261210`, puis `apply --cached` du patch D-725, puis `apply --cached --check` de ce patch : **OK**. Les deux patchs sont lus sans CR (`tr -d '\r'`) : avec `core.autocrlf=true`, le fichier de travail du patch D-725 est en CRLF alors que les blobs sont en LF.
- Signalé : deux patchs en attente portent déjà le numéro D-725 (`PERF-CALENDRIER-AFFICHAGE-IMMEDIAT` et `PLANIFIER-GRILLE-CRENEAUX`). Cette collision est antérieure et n'a pas été traitée.

## Tests

- `npx jest --maxWorkers=2 src/features/planning/__tests__/planningGrid.test.ts src/features/planning/__tests__/PlanningScreen.integration.test.tsx` : **PASS**, 91 tests sur 91.
  - Nouveaux tests : le cas exact de Hermann (unitaire et intégration, enregistré `2/2`) ; un créneau vidé est retiré ; il reste au moins 2 créneaux ; la suppression n'est pas proposée à 2 créneaux ; une séance seule a ses créneaux pleins ; le décochage du dernier cercle est refusé ; une planification enregistrée non conforme est ouverte telle quelle, puis normalisée à la première modification.
  - Tests ajustés (annotés `[… — remplacé]`) : `withCycle(grid, 0).cycle` vaut 2 (avant : 1) ; dans le test RM-263, les colonnes vides sont retirées.
- `npx jest --maxWorkers=2 src/features/planning/__tests__/planningDraft src/features/planning/__tests__/PlanningScreen.cycles.d711.test.tsx src/features/planning/__tests__/PlanningScreen.programmeDeuxPlanifications.test.tsx` : **PASS**, 10 tests sur 10.
- `npx tsc --noEmit -p .` : **PASS**.
- ESLint sur les 4 fichiers modifiés : **PASS**.
- `rc.js` (React Compiler) sur `planningGrid.ts`, `planningDraft.ts` et `PlanningScreen.tsx` : aucun KO.
- Non lancés, car ils échouent déjà sur la base et sont hors périmètre : `migration041.hiit`, `ProgramCreationAbandon.integration`, D-714 « recette 1 / 3 ».

## À vérifier sur iPhone

- Le cas de Hermann : A pointée partout, B seulement en #1, retrait de A par « Changer ». B doit apparaître pointée en #1 et en #2, avec la mention « à chaque fois », et l'enregistrement doit être possible.
- Le retrait d'une séance qui occupait seule le créneau #3 : la colonne #3 disparaît.
- Avec deux créneaux, l'appui long sur #1 ou #2 n'ouvre aucun menu.

## Fichiers modifiés

- `src/features/planning/planningGrid.ts`
- `src/features/planning/planningDraft.ts`
- `src/features/planning/__tests__/planningGrid.test.ts`
- `src/features/planning/__tests__/PlanningScreen.integration.test.tsx`
- `_bmad-output/GRILLE-CRENEAUX-INVARIANTS/integration-documentaire-registre.apres-D725-grille.patch` (nouveau)
- `.github/orchestration/reports/2026-12-27_GRILLE-CRENEAUX-INVARIANTS.md` (ce rapport)

## Commit final et état Git

Un seul commit sur `fix/grille-creneaux-invariants`, à partir de `33f79c123`. Son hash est communiqué dans la réponse de livraison, puisqu'un commit ne peut pas contenir son propre hash. Rien n'est poussé ni fusionné.
