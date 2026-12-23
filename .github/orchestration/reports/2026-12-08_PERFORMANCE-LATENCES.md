# 2026-12-08 — PERFORMANCE-LATENCES : délais entre l'appui et l'action (quatre parcours)

## Identifiant et objectif

- **Mission** : PERFORMANCE-LATENCES.
- **Constat de Hermann** (recette iPhone du 08/12/2026, texte exact) : « à noter des problèmes persistant de performance : latences entre le moment ou on appui sur un bouton et le moment ou l'action se déroule :
  - Affichage du catalogue des mouvements : 0,5 à 1s écran blanc en attendant l'affichage
  - Appui sur Séances du Catalogue : rien ne se passe pendant +0,5s avant que le catalogue ne s'affiche
  - Agenda <> Routines : 0,5 s écran blanc avant affichage du contenu
  - Agenda, passage d'un jour à l'autre : décalage entre le moment ou on appui et le moment ou la liste défile »
- **Objectif** : retrouver le chemin de code de chaque parcours, comparer l'historique, identifier les causes, corriger ce qui est démontrable et local sans changer le comportement ni le rendu, proposer la mesure sur iPhone.
- **Type** : diagnostic et correction (classe D).

## Branche et commit de départ

- Branche `fix/performance-0812`, créée depuis `feat/distance-lot-1-socle-exercice-libre` au commit `71394f1c9`.
- Worktree `C:\Dev\KODJO-DIST-PERF` (jonction `node_modules` vers `C:\Dev\Application-routine\node_modules`). `C:\Dev\KODJO-DISTANCE`, servi par Metro à l'iPhone, n'a pas été touché.

## Périmètre demandé

Les quatre parcours ci-dessus : chemin de code, historique, causes (démontrées, plausibles, indéterminées), corrections locales avec test ciblé, mesures sans iPhone, mesure ciblée proposée pour l'iPhone.

## Périmètre réellement traité

- Lecture du code des quatre parcours et de leurs dépendances (services, dépôts SQLite, listes, gestes, fondus).
- Historique : rapports `2026-11-20_AGENDA-PERFORMANCE.md`, `2026-11-21_DIAG-CPU-MEMOIRE.md`, `2026-12-04_RECETTE-0412-ECARTS-LOT29-ET-REMARQUES.md` (remarque q) et commits cités plus bas.
- Mesures sur une **copie** de la base de l'iPhone exportée le 02/12/2026 (`kodjo-export-20261202-083539.db`, version 45, migrée en mémoire temporaire ; l'original n'est pas ouvert) : 31 séances, 111 exercices, 80 mouvements, 37 routines, 851 Exécutions dont 55 liées à un créneau.
- Une correction (Routines) ; un outil de mesure sur iPhone désactivé par défaut ; deux bancs facultatifs.
- **Non traité** : aucune mesure sur iPhone (aucun accès) ; aucune refonte de liste (voir propositions).

## Diagnostic historique (CLAUDE.md, « Diagnostic historique obligatoire »)

| Date | Événement | Référence |
|---|---|---|
| 06/11 | Liste des Mouvements : apparition en fondu demandée par Hermann (« la c'est une apparition brute ») | `8a5befaf0` |
| 19/11 | Calendrier : vue Journal (Routines) ; la bascule Agenda ↔ Journal démonte une vue et monte l'autre | `0fab1d1be` |
| 20/11 | Premier constat de lenteur de l'Agenda ; corrigé (créneaux 8 à 10 fois plus rapides, une lecture) | `53630b9f5`, rapport `2026-11-20_AGENDA-PERFORMANCE.md` |
| 20-22/11 | Journal : état actif / terminé puis test des créneaux commencés, ajoutés en lectures séparées | `cd623f407`, `1d017b660` |
| 21/11 | Agenda : lecture de toutes les Exécutions avec le nom tiré de l'instantané (`json_extract`) | `39e74f3fa` |
| 22/11 | Agenda : sections recréées à chaque toucher d'un jour (régression) | `1d017b660` |
| 25/11 | Carte de Séance : mosaïque et ligne des mouvements mesurée (`MovementLine`) | `ca5f097fe` |
| 26/11 | Règle unique du glisser-pour-options : chaque carte des listes porte sa racine de gestes et son `Pan` natif | `feb2c5093` |
| 04/12 | **Même constat** (remarque q, mêmes quatre parcours). Corrigé : familles des Mouvements sans requête par famille ; Agenda, sections plus recréées au toucher d'un jour. Non corrigés : Séances (liste non virtualisée), Agenda ↔ Routines (vues démontées) — « refonte, décision à prendre » | `5093143f4` |
| 06/12 | Règle générale des mouvements : fondu porté de 450 à 600 ms partout, dont la liste des Mouvements | `0ac7db0e2` |
| 08/12 | Constat « persistant » (présente mission) | — |

- **Introduction et détection** : le constat est antérieur au 04/12. La correction du 04/12 traitait les lectures, pas le rendu. Aucune « dernière preuve de succès comparable » n'existe : aucun parcours n'a été mesuré sur iPhone avant ou après une correction. Le 08/12 est donc une **détection persistante**, pas une régression attribuable à un commit précis.
- **Attribution** : aucun commit unique n'est désigné comme cause. Le fondu porté à 600 ms le 06/12 et les racines de gestes par carte du 26/11 sont des **aggravations plausibles**, non démontrées : Jest ne mesure ni les animations natives ni le coût natif des gestes.

## Mesures (ordinateur, Node — pas l'iPhone)

### Lectures SQLite (banc `latences.realCopy.bench.test.ts`, médiane de 5)

| Parcours | Durée | Requêtes |
|---|---|---|
| Catalogue des mouvements (`listEntries`) | 3 à 6 ms | 7 |
| Catalogue des séances (`listCatalogueSessions` + projection) | 12 à 25 ms | 12 |
| Routines **avant** (3 lectures en parallèle) | 9 à 18 ms | 12 |
| Routines **après** (`journalData`) | 6 à 13 ms | 6 |
| Agenda (`agendaData`, 8 semaines) | 24 à 42 ms | 7 |
| dont toutes les Exécutions (`listForAgenda`) | 11 ms | 1 |

Les écarts entre exécutions viennent de la charge de la machine (une autre session lançait des tests).

### Rendu React (banc `latences.realCopy.render.bench.test.tsx`, Profiler, troisième montage)

| Parcours | Rendus | Temps de rendu React | Détail |
|---|---|---|---|
| Liste des Mouvements (80) | 4 | 168 à 207 ms | un rendu de 152 à 196 ms : toutes les entrées montées d'un coup |
| Liste des Séances (31 cartes) | 5 | 175 à 224 ms | premier rendu de 186 à 214 ms |
| Routines (37) | 3 | 99 à 110 ms | dernier rendu de 69 à 80 ms |
| Agenda (2 semaines) | 3 | 341 à 526 ms | **94 cartes sur 14 jours** ; dernier rendu de 315 à 497 ms |
| Agenda, toucher d'un jour | 1 | 0 à 25 ms | — |

- **Conclusion des mesures** : les lectures (3 à 42 ms) sont faibles devant le rendu (100 à 500 ms dans Jest). Le travail dominant est le **nombre de composants montés d'un coup** par des listes non virtualisées.
- **Profil processeur** : aucune fonction métier ne domine. L'essentiel du temps est la création des éléments React (`jsx`, `createElement`).
- Ces chiffres sont des ordres de grandeur du travail JavaScript. Ils n'incluent ni le montage natif, ni la mise en page, ni les animations, ni le surcoût de la version de développement.

## Constats par parcours

### 1. Affichage du catalogue des mouvements

- **Chemin** : `app/(tabs)/index.tsx` → `CatalogueScreen` (`src/features/sessions/CatalogueScreen.tsx`) → segment `movements` → `MovementCatalogueList` (ou `MovementCatalogueGrid`) → `useMovementCatalogue` → `MovementCatalogueService.listEntries`.
- **Démontré (code)** : la liste est **démontée** quand on quitte le segment et **remontée** à chaque retour.
  - Au remontage : état `loading` (indicateur), relecture, puis montage des 80 entrées d'un coup dans une `ScrollView`.
  - Puis **fondu d'apparition de 600 ms** avec montée (`listAppear`, `MOTION_FADE_MS`) : le contenu part d'une opacité nulle.
- **Démontré (mesure)** : rendu React de la liste de 152 à 196 ms dans Jest ; lecture de 3 à 6 ms.
- **Plausible** :
  - l'écran blanc perçu cumule le montage, natif compris, et le début du fondu de 600 ms ;
  - le fondu, demandé le 06/11, est passé de 450 à 600 ms le 06/12.
- **Corrigé** : rien. Le fondu est une demande de Hermann. La virtualisation de cette liste touche le glisser-déposer des familles, qui mesure toutes les cartes : c'est une refonte.

### 2. Appui sur « Séances » du Catalogue

- **Chemin** : `CatalogueScreen.changeSegment` → `ReadyBody` → `SessionCatalogueList` (`SheetMotionScrollView`, une `SheetMotionView` + `SwipeActionsRow` + `SessionCard` par séance).
- **Démontré (code)** : les données sont déjà en mémoire, chargées au focus de l'écran. Tout le délai est donc du **rendu**.
  - L'appui change le segment.
  - Le même rendu monte les 31 cartes et démonte la liste des Mouvements.
  - Rien ne change à l'écran avant la fin de ce rendu : c'est le « rien ne se passe ».
- **Démontré (mesure)** : premier rendu de 186 à 214 ms dans Jest pour 31 cartes.
- **Plausible, non mesuré** (natif ou postérieur à l'affichage) :
  - chaque carte porte sa racine de gestes et son `Pan` natif (`GestureHandlerRootView` + `GestureDetector`, depuis le 26/11, `feb2c5093`) ;
  - une mosaïque d'images (`ca5f097fe`) ;
  - une ligne des mouvements mesurée par `onLayout` sur chaque nom et chaque « +N » possible. Cela donne une cascade de rendus après l'affichage, qui occupe le fil JavaScript.
- **Corrigé** : rien (voir propositions).

### 3. Agenda ↔ Routines

- **Chemin** : `app/(tabs)/calendar.tsx`. La vue choisie rend `CalendarWeekScreen` **ou** `JournalScreen`. Chaque bascule démonte l'une et monte l'autre, qui relit tout au focus.
  - Agenda : catalogue des séances (12 requêtes) + `agendaData` (7 requêtes).
  - Routines : catalogue des séances + lectures du Journal.
- **Démontré (code et mesure)** :
  1. **Routines** : trois lectures en parallèle relisaient deux fois les routines et deux fois les Exécutions liées. Mesure : 12 requêtes. **Corrigé** : 6 requêtes.
  2. **Agenda** : montage de 94 cartes pour les deux semaines initiales, soit un dernier rendu de 315 à 497 ms dans Jest, après la lecture.
- **Plausible** : `listForAgenda` extrait le nom de chaque Exécution de son instantané JSON (`json_extract`), soit 851 instantanés analysés à chaque ouverture de l'Agenda (11 ms sur 24 à 42 ms dans Node).

### 4. Agenda, passage d'un jour à l'autre

- **Chemin** : `CalendarWeekScreen.selectDay` → `setSelectedDay`, `setPendingScrollDay`, puis `scrollTo({ animated: true })` vers la section mesurée.
- **Démontré (mesure)** : depuis la correction du 04/12, un toucher coûte un rendu de 0 à 25 ms dans Jest. Les sections ne sont plus recréées.
- **Indéterminé** : la cause du décalage restant n'est pas visible dans le code. Pistes :
  - `onPress` se déclenche au relâchement du doigt ;
  - le défilement animé est mené par iOS ;
  - le fil JavaScript peut être occupé par autre chose au moment de l'appui (mises en page en cascade, version de développement).
- La mesure ciblée ci-dessous sépare ces trois temps.

### Facteur commun plausible : version de développement

- D'après le contexte de recette, l'iPhone exécute le JavaScript **servi par Metro en mode développement** (`APP_VARIANT=development`).
- En développement, il n'y a ni minification ni optimisations de production, et React fait des contrôles supplémentaires.
- Le rapport `2026-11-21_DIAG-CPU-MEMOIRE.md` relevait déjà ce coût (`dev=true`, `runWithFiberInDEV`).
- Les durées ressenties sont donc vraisemblablement plus longues qu'en version de production. C'est **non démontré** et cela reste à mesurer.

## Modifications réalisées

1. **`b83fc1616`** — `perf(routines)` :
   - `PlanningService.journalData()` lit les routines, l'état actif / terminé et les créneaux commencés en une lecture ;
   - `JournalScreen` l'utilise. Valeurs identiques aux trois appels séparés.
2. **`744408d0a`** — `chore(mesure)` :
   - `src/shared/utils/latencyTrace.ts` écrit des traces `[latence]` horodatées dans la console de Metro ;
   - **désactivées par défaut** : elles ne s'activent qu'avec `EXPO_PUBLIC_KODJO_TRACE_LATENCES=1` ;
   - points tracés dans `CatalogueScreen`, `MovementCatalogueList`, `SessionCatalogueList`, `calendar.tsx`, `JournalScreen`, `CalendarWeekScreen` ;
   - la garde des textes en dur ignore les arguments de `traceLatency` comme ceux de `console.*`.
3. **`5adb836cf`** — `test(mesure)` : deux bancs facultatifs (`KODJO_DB_COPY`), ignorés sans la variable.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** (vérifié par les suites ci-dessous) :
  - rendu, fondus et durées ;
  - listes, gestes et défilement vers le jour ;
  - contenu des Routines (mêmes routines, même état actif / terminé, mêmes créneaux commencés) ;
  - aucune suppression de règle de lint ajoutée dans un composant compilé par le React Compiler.
- **CHANGE** : lectures du Journal ; appels de trace, sans effet sans la variable.
- **FORBIDDEN (respecté)** : aucune migration, aucun changement de schéma, aucune primitive remplacée, aucune refonte de liste, aucun Metro lancé ni arrêté, aucun navigateur.

## Preuves et tests

- `npx jest --maxWorkers=1` sur `JournalScreen.integration`, `CalendarWeekScreen.integration`, `SessionCatalogueList.e5`, `CatalogueScreen`, `CatalogueScreen.cat1`, `MovementCatalogueList.b5`, `MovementCatalogueList.r0611`, `TabsLayoutSearch.integration` : **8 suites, 131 tests réussis sur 131**.
- **Nouveau test** (`JournalScreen.integration`, « recette iPhone du 08/12/2026 ») : une lecture des routines et une des Exécutions liées par chargement ; mêmes valeurs que les appels séparés.
  - Il **échoue sur l'ancien code** : 2 appels au lieu de 1 (vérifié en remettant temporairement l'ancien `JournalScreen.tsx`).
- `routineNameUnique.test.ts`, `occurrenceModification.test.ts` (utilisateurs de `routineActivity`) : réussis (38 tests sur 38 avec le Journal, avant l'ajout du nouveau test).
- `latencyTrace.test.ts` : 2 sur 2. On vérifie qu'aucune trace n'est écrite sans la variable, et que le format est correct avec elle.
- `hardcodedUserText.test.ts` : 1 sur 1.
- `npx tsc --noEmit -p .` : 0 erreur. `eslint` sur les fichiers modifiés : 0 erreur, 0 avertissement.
- Bancs lancés avec `KODJO_DB_COPY` sur la copie du 02/12 : chiffres ci-dessus.
- Suite Jest complète : **non lancée** (consigne : fichiers concernés seulement, mémoire limitée).

## Hypothèses non démontrées

1. La version de développement multiplie les durées sur l'iPhone.
2. Le fondu de 600 ms de la liste des Mouvements constitue une part importante de « l'écran blanc ».
3. Les racines de gestes par carte (26/11) et la cascade `onLayout` de `MovementLine` coûtent un temps natif ou JavaScript notable.
4. Le décalage du changement de jour vient de l'appui au relâchement, du défilement animé d'iOS, ou d'un fil JavaScript occupé.

## Propositions (non faites : changement de comportement ou refonte)

| # | Proposition | Gain estimé | Effet / risque | Effort |
|---|---|---|---|---|
| P0 | **Mesurer d'abord en version de production** : Metro démarré avec `npx expo start --no-dev --minify` (même iPhone, mêmes parcours), puis comparer aux traces en développement | Établit la vraie référence ; aucune modification de code | Aucun | Une séance de recette |
| P1 | Agenda : liste virtualisée (`SectionList`) ou rendu des seules sections proches de l'écran | Rendu d'ouverture réduit d'environ 80 à 90 % (≈ 10 cartes visibles sur 94) | Défilement vers le jour, réserve basse et hauteurs de sections reposent aujourd'hui sur la mesure de toutes les sections : à réécrire et à recetter | 1 à 2 jours |
| P2 | Séances : liste virtualisée (`FlatList`) | Environ 75 % (≈ 8 cartes visibles sur 31), davantage avec plus de séances | Animations d'entrée et de sortie des cartes (`SheetMotionView`) à reprendre | 0,5 à 1 jour |
| P3 | Mouvements : liste virtualisée | Environ 85 % du rendu (≈ 10 entrées visibles sur 80) | Le glisser-déposer des familles mesure toutes les cartes : refonte | 2 à 3 jours |
| P4 | Agenda / Routines (et segments du Catalogue) gardés montés, masqués | Bascule sans relecture ni remontage | **Comportement changé** (jour choisi, défilement et fondu d'apparition conservés au retour ; rechargements des vues masquées) : arbitrage de Hermann | 0,5 jour |
| P5 | Agenda : nom des Exécutions mis en cache (l'instantané n'est jamais réécrit) | ≈ 11 ms sur 24 à 42 ms de lecture dans Node | Faible ; change le contrat dépôt / service | 0,5 jour |
| P6 | Fondu d'apparition des Mouvements (600 ms) | Jusqu'à 600 ms d'affichage complet en moins | Demande du 06/11 et règle du 06/12 : arbitrage de Hermann | — |

## Vérifications restant à effectuer sur l'iPhone (mesure ciblée)

1. **Activer les traces**. Seulement pour la séance de mesure : démarrer Metro avec la variable `EXPO_PUBLIC_KODJO_TRACE_LATENCES=1`. En PowerShell : `$env:EXPO_PUBLIC_KODJO_TRACE_LATENCES = "1"` avant la commande habituelle. Cette branche doit avoir été intégrée à la ligne servie.
2. **Refaire les quatre parcours** et relever les lignes `[latence]` de la console. Chaque ligne donne l'écart depuis l'appui :
   - **Mouvements** : `Catalogue : appui sur le segment movements`, puis `Mouvements : lecture du catalogue`, `Mouvements : N entrées lues`, `Mouvements : liste rendue, début du fondu d'apparition`. Le fondu dure ensuite 600 ms.
   - **Séances** : `Catalogue : appui sur le segment sessions`, puis `Séances : liste rendue`.
   - **Agenda ↔ Routines** : `Calendrier : appui sur la vue …`, puis `Agenda : lecture`, `Agenda : N créneaux lus`, `Agenda : liste rendue avec les données`. Ou bien `Routines : lecture`, `Routines : N routines lues`, `Routines : liste rendue`.
   - **Jour** : `Agenda : appui sur le jour …`, puis `Agenda : défilement demandé`, `Agenda : premier événement de défilement`.
3. **Refaire la même série avec P0** (`--no-dev --minify`) pour séparer le coût du mode développement.
4. **Vérifier la correction des Routines** : le contenu est identique (cartes, compteurs Actives / Terminées, créneaux à venir).

## Éléments non corrigés ou hors périmètre

- Les propositions P1 à P6.
- Le rafraîchissement continu de l'Exécution en Pause (`2026-11-21_DIAG-CPU-MEMOIRE.md`) : hors des quatre parcours.

## Synchronisation code / documentation

- Classe **D** (technique) pour les trois commits.
- Aucun document fonctionnel modifié ; aucune correction préparée en attente.

## Fichiers modifiés

- `src/features/planning/PlanningService.ts`
- `src/features/planning/JournalScreen.tsx`
- `src/features/planning/CalendarWeekScreen.tsx`
- `app/(tabs)/calendar.tsx`
- `src/features/sessions/CatalogueScreen.tsx`
- `src/features/sessions/SessionCatalogueList.tsx`
- `src/features/activities/MovementCatalogueList.tsx`
- `src/shared/utils/latencyTrace.ts` (nouveau)
- Tests :
  - `src/shared/utils/__tests__/latencyTrace.test.ts` (nouveau) ;
  - `src/shared/i18n/hardcodedUserText.test.ts` ;
  - `src/features/planning/__tests__/JournalScreen.integration.test.tsx` ;
  - `src/features/planning/__tests__/latences.realCopy.render.bench.test.tsx` (nouveau) ;
  - `src/infrastructure/database/__tests__/latences.realCopy.bench.test.ts` (nouveau).
- Ce rapport.

## Commit final et état Git

- Commits de code : `b83fc1616`, `744408d0a`, `5adb836cf`.
- Commit de ce rapport : celui qui le contient, communiqué dans le compte rendu.
- Branche `fix/performance-0812` : ni poussée ni fusionnée. Arbre propre après commit.
