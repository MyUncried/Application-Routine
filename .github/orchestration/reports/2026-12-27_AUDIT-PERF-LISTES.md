# 2026-12-27 — AUDIT-PERF-LISTES

## Identifiant et objectif

- **Mission** : audit, sans correction.
- **Demande de Hermann (27/12/2026)** : « La performance s'est dégradée sérieusement sur l'ensemble […] de l'affichage des listes. […] j'ai l'impression que des bonnes pratiques n'ont pas vraiment été appliquées. Concernant le code, peux-tu vérifier cela sur chacune des listes affichée ? Et Definir aussi quelles sont les bonnes pratiques qu'il faut appliquer dans ces cas ? »
- **Type** : audit. Aucun fichier applicatif n'est modifié.

## Branche et commit de départ

- Code audité : `integration/fortime-programmes-20261211` en `6d4687951`, dans `C:\Dev\KODJO-INTEG-FT-PROG`, en lecture seule.
- Rapport écrit sur `diag/perf-listes`, partie du même commit.

## Périmètre

- **Demandé** : toutes les listes affichées.
- **Traité** : quatre audits statiques en parallèle :
  - Mouvements, catalogue et référentiels ;
  - Séances, Préférences et Diagnostics ;
  - Programmes, hors calcul du brouillon déjà diagnostiqué dans `2026-12-27_DIAG-PERF-OUVERTURE-PROGRAMME.md` ;
  - Agenda, Plan, Journal, Planifier et Exécution.
- Cinq constats majeurs ont été revérifiés directement par la session principale (voir « Preuves »).

## Constat d'ensemble

Le défaut est **systémique**. Il ne tient ni à un écran ni à une liste. Trois familles de causes se cumulent.

### A. Couche données (cause principale)

1. **Lectures dans des boucles (N+1)** : une ou plusieurs lectures complètes par élément affiché (programme, routine, créneau, famille de mouvements).
2. **Lectures complètes pour un petit besoin** :
   - le catalogue complet des séances (13 requêtes et assemblage de toutes les structures) pour obtenir des **noms** ou des **identifiants** ;
   - tout l'historique des exécutions relu à chaque appel, des dizaines de fois par chargement.
3. **Aucun cache** : à chaque retour au premier plan, chaque remontage, chaque semaine ajoutée et parfois chaque frappe, tout est relu, même le segment non affiché.
4. **Transactions exclusives pour de simples lectures** : nouvelle connexion SQLite, `BEGIN`, `COMMIT`, fermeture.
5. **Calculs non bornés** : les occurrences d'une routine sont développées sur toute sa durée de vie avant d'être filtrées sur la fenêtre affichée.

Rappel de coût : avec expo-sqlite 57, chaque requête fait 3 à 4 allers-retours natifs asynchrones.

### B. Couche rendu

1. **Pas de virtualisation** : 5 `FlatList` dans toute l'application. Les autres listes sont des `ScrollView` qui montent tous les éléments par `.map`.
2. **Mémoïsation absente ou cassée** :
   - 6 `React.memo` dans toute l'application ;
   - React Compiler activé (`app.json:83`), mais abandonné sur les écrans les plus lourds : écriture de ref pendant le rendu, `eslint-disable` des règles React, règle des hooks enfreinte ;
   - modèles lourds recalculés dans le corps du rendu, sans `useMemo`.
3. **État global trop haut** : écrans de 1 300 à 12 800 lignes avec 25 à 70 `useState`. Chaque saisie ou glissé re-rend toute la liste.
4. **Travail par élément** :
   - animations de mise en page, d'entrée et de sortie sur chaque carte ;
   - une racine de gestes par ligne ;
   - `onLayout` suivi d'un `setState` par élément ;
   - `setState` à chaque image de défilement.

### C. Déclencheurs

- Rechargement au focus (`useFocusEffect`) sans vérifier que les données ont changé.
- Rechargement à chaque frappe ou filtre, sans debounce.
- Remontage forcé de l'écran par une clé.

## Constats par liste

Gravité : F = forte, M = moyenne, f = faible. Requêtes comptées dans le code ; volumes supposés : 16 programmes actifs, 22 programmes, environ 5 routines par programme, environ 40 routines.

### Programmes

| Liste | Où | Données | Rendu | G |
|---|---|---|---|---|
| Carrousel Actifs | `ProgramActiveCarousel.tsx:143`, `ProgramService.ts:328` | `carouselDetails` **par programme** (≈ 33 requêtes, dont 2 catalogues complets des séances et 2 historiques) : **≈ 530 requêtes pour 16 programmes**, relancées à chaque nouvelle liste de résumés (focus, frappe, onglet) | `renderItem` et séparateur définis en ligne (séparateur remonté à chaque rendu), carte non mémoïsée, `setPage` au défilement qui re-rend toutes les cartes, pas de `getItemLayout` | F |
| Liste Actifs/Terminés | `ProgramCatalogue.tsx:332`, `ProgramService.ts:296` | `listSummaries` ≈ 80 requêtes, historique relu environ 38 fois, rechargé à chaque focus du Catalogue, quel que soit le segment | `ScrollView` + `map` (acceptable pour 22), pas de mémoïsation, frise mesurée par `onLayout` | M |
| Frise du programme | `ProgramSheetScreen.tsx:1699`, `ProgramPlan.tsx` | Brouillon (≈ 735 requêtes, rapport précédent), plus `routinesOf` et catalogue à chaque focus | `buildProgramPlan` hors `useMemo`, props recréées : le `memo(DayStripContent)` est inopérant et toute la frise est re-rendue à chaque état de cet écran de 3 000 lignes | F |
| Vue Liste et Tableau du plan | `ProgramPlanDescriptive.tsx:218` | – | `buildDescriptivePlan` à chaque rendu, aucune virtualisation | M |
| Paliers | `RoutineLevelsSheet.tsx`, `RoutineLevelService.ts:489` | `editor()` : 50 à plus de 120 requêtes en série (routine relue 2 à 3 fois, une `loadSession` par séance, N+1 par paramètre « Niveau ») | Toute la feuille re-rendue à chaque case, défilement horizontal avec `useNativeDriver: false` | M |
| Rattacher, Choix d'un programme, Partir d'un programme | `ProgramAttachSheet.tsx:64`, `ProgramChoiceSheet.tsx`, `ProgramCopySourceScreen.tsx` | Un `listSummaries` complet (≈ 80 requêtes) pour une liste de choix | – | M |

### Agenda, Plan, Journal, Planifier, Exécution

| Liste | Où | Données | Rendu | G |
|---|---|---|---|---|
| Agenda et Historique | `CalendarWeekScreen.tsx:361` | `agendaData` (8 à 9 requêtes) **puis `slotLevels` par routine de programme** (≈ 29 requêtes et 3 lectures de l'historique chacun, plus une requête par créneau commencé) : **≈ 1 200 à 1 500 requêtes pour 40 routines**, relancées au focus, au remontage et à chaque ajout de semaines (relecture de toute la plage) | `ScrollView` avec tous les jours, `sections` reconstruites à chaque image du montage progressif (comparaison profonde par jour), `onLayout` puis `setSectionHeights` par section, `setSelectedDay` au défilement | F |
| Plan (semaine × routines) | `PlanScreen.tsx:163` | `agendaData` complet à chaque semaine glissée ou à chaque focus, sans cache par semaine | `buildPlanWeek` mémoïsé (bien) | M |
| Journal | `JournalScreen.tsx:473`, `journal.ts:179` | `summary` par routine de programme (≈ 14 requêtes chacune) | `routineProgress(routine, executions)` **dans le rendu** pour chaque ligne : développement des occurrences et filtrage de l'historique à chaque re-rendu. `onLayout` avec `setState` par nom d'exercice | F |
| Filtre des routines | `RoutineFilterSheet.tsx`, `PlanningService.ts:523` | Développement complet de toutes les routines | `sessionsOf` appelé 2 fois par routine | M |
| Planifier (ouverture) | `PlanningScreen.tsx:357`, `:585` | `routineActivity` lit tout pour une routine, `loadLevels` lancé deux fois au montage | – | M |
| Rappels (pas une liste) | `ReminderScheduler.ts:89` | 2 catalogues complets, l'historique, puis jusqu'à 60 annulations et 60 programmations natives en série, **attendues par chaque sauvegarde** | – | M |
| Exécution, Fin et Avant séance | `ExecutionScreen.tsx:722` | `prepare` complet par séance pour lire un nom | Petites listes | f |

### Séances

| Liste | Où | Données | Rendu | G |
|---|---|---|---|---|
| Catalogue des Séances | `CatalogueScreen.tsx:286`, `SessionCatalogueList.tsx:287` | ≈ 18 requêtes, dont `allInstalledSheets` en transaction exclusive avec `JSON.parse` de chaque fiche. Au focus, séances **et** programmes rechargés : au moins 2 catalogues complets | **`CatalogueScreen` abandonné par le React Compiler** (ref écrite pendant le rendu, l.240). Toutes les cartes re-rendues à chaque mise à jour, `ScrollView` + `map`, 2 vues Reanimated animées et un geste par carte | F |
| Recherche et étiquettes | `sessionCatalogueContext.ts:62` | En mémoire | Filtrage à chaque rendu, sans debounce, animations de mise en page relancées à chaque frappe | M |
| Glissé (archiver, dupliquer) | `SessionCatalogueList.tsx:174` | Catalogue complet assemblé pour récupérer des identifiants, puis rechargement complet | `setTranslateX` à chaque image | M |
| Composition | `CompositionScreen.tsx`, `ActivityDefinitionService.ts:246` | **N+1 à chaque focus** : `listGroup` par famille, en série (6 + 6 × familles, soit ≈ 246 requêtes pour 40 familles) | Écran de 12 800 lignes avec 70 `useState`, liste et cartes abandonnées par le compilateur (5 `eslint-disable`, règle des hooks), `onLayout` avec `setState` en cascade | F |
| Exercice libre | `FreeExerciseScreen.tsx:414` | ≈ 8 requêtes | `ScrollView` sur **tout** le catalogue des mouvements, bibliothèques comprises, sans debounce | F |
| Sélecteurs de séance | `useSessionCatalogue`, 8 appels | Catalogue complet relu à chaque montage | – | M |
| Chronologie de la Composition | `CompositionChronology.tsx:176` | – | **Exemple à suivre** : `FlatList` avec `keyExtractor`, `getItemLayout`, `windowSize`, composant compilé | – |

### Mouvements et bibliothèques

| Liste | Où | Données | Rendu | G |
|---|---|---|---|---|
| Catalogue des Mouvements (Liste) | `MovementCatalogueList.tsx:1384` | `listEntries` = 8 lectures de tables entières en série, plus les référentiels, à **chaque focus** | Pas de virtualisation. Par carte : 2 vues Reanimated avec `LinearTransition`, 1 `Animated.Value`, 1 `onLayout`, **1 `GestureHandlerRootView` par ligne**. Aucune mémoïsation | F |
| Recherche et filtres | `MovementCatalogueList.tsx:440` | Classement complet calculé 2 fois par frappe, sans debounce | Re-rendu des N cartes animées | F |
| Bibliothèque personnelle | `PersonalLibraryScreens.tsx:271` | `listEntries` (8 requêtes) **à chaque caractère tapé**, plus 16 requêtes au montage | Même liste que ci-dessus | F |
| Sélection de Mouvements | `MovementSelectionScreen.tsx:151` | `listEntries` en double au montage (16 requêtes) | – | F |
| Bibliothèques (Profil, installées, liste) | `ProfileLibrariesSection.tsx:53`, `LibraryScreens.tsx:1049` | Lectures en série, **chacune dans une transaction exclusive** (24 appels dans `SqliteCatalogueRegistry.ts`) | – | M |
| Grille, recherche de l'éditeur, niveaux, filtres, référentiels | divers | Correct ou petits volumes | `renderItem` en ligne, pas de debounce | f |

## Les causes les plus graves (classées)

1. **N+1 de paliers dans l'Agenda** (`CalendarWeekScreen.tsx:361` → `slotLevels`) : environ 1 200 à 1 500 requêtes par chargement. Introduit par `2c09dc1ac` (26/12, D-714).
2. **Brouillon du programme rejoué à l'ouverture** : environ 735 requêtes pour 5 routines (`ebce856f7`, refonte A, 27/12).
3. **Carrousel des programmes** : environ 530 requêtes, relancées à chaque frappe, au focus et à chaque changement d'onglet.
4. **Catalogue complet des séances lu pour des noms** (`SessionServiceProvider.tsx:227-229`) : 2 fois par carte du carrousel, plus les rappels et les résumés.
5. **Historique complet des exécutions relu sans cache**, et en partie dans le rendu (Journal).
6. **Listes non virtualisées avec animations et geste par carte** : Catalogue des Mouvements et des Séances, Exercice libre.
7. **Écrans abandonnés par le React Compiler** : `CatalogueScreen`, `CompositionScreen`.

## Analyse historique

| Mécanisme | Commit | Date | Attribution |
|---|---|---|---|
| Paliers sur toutes les cartes de l'Agenda et de l'Historique | `2c09dc1ac` (D-714) | 26/12/2026 | Introduction démontrée ; part dans la lenteur plausible |
| Brouillon unique rejoué en entier | `ebce856f7` (refonte A) | 27/12/2026 | Démontrée en volume (rapport précédent) |
| Racine de gestes par ligne | `feb2c5093` | 26/11/2026 | Introduction démontrée ; poids non mesuré |
| Animations de mise en page par carte | `8a5befaf0` | 06/11/2026 | Introduction démontrée ; poids non mesuré |
| Transaction exclusive sur connexion neuve | `a47a6e239` | 20/11/2026 | Introduction démontrée ; impact plausible |

- La dégradation récente, ressentie partout, correspond aux ajouts des 26 et 27/12. Ils ajoutent chacun des centaines de requêtes sur des écrans très fréquentés (Agenda, Programmes, modale du programme).
- Les défauts de rendu sont plus anciens : ils ralentissaient déjà sans être aussi visibles.
- Aucune mesure comparable sur l'iPhone avant et après n'a été conservée.

## Bonnes pratiques à appliquer (règle proposée pour KODJO)

### Données

1. **Une lecture par écran, jamais par élément.**
   - Charger en lot : `WHERE routine_id IN (…)`, `GROUP BY program_id`.
   - Interdire tout `await` de lecture dans une boucle sur des éléments affichés.
2. **Projection minimale.**
   - Lire seulement les colonnes utiles : `SELECT id, name, status FROM sessions` pour des noms, et non l'assemblage du catalogue.
3. **Lire une fois, passer en paramètre.**
   - Une donnée déjà lue (routines, historique) est passée aux services suivants, jamais relue.
4. **Cache de lecture en mémoire, invalidé par les écritures.**
   - Chaque service tient un numéro de version, incrémenté à chaque écriture.
   - Au retour au premier plan, on ne relit que si la version a changé.
   - On affiche les anciennes données pendant une relecture.
5. **Transactions réservées aux écritures** : les lectures passent par la connexion partagée.
6. **Calculs bornés à la fenêtre affichée.**
   - Développer les occurrences seulement sur la période visible.
   - Mémoïser par version de la routine.
   - Indexer par `Map`, jamais de `find` ou de `filter` dans une boucle.
7. **Lectures indépendantes en parallèle** (`Promise.all`), un seul `setState` groupé à l'arrivée.
8. **Aucune entrée-sortie déclenchée par une frappe** : filtrer en mémoire, avec `useDeferredValue` ou un debounce.
9. **Les traitements de fond n'attendent pas** : rappels et notifications après la sauvegarde, sans la bloquer ; diff plutôt que « tout annuler, tout reprogrammer ».

### Rendu

10. **Liste virtualisée au-delà d'environ 20 éléments.**
    - `FlatList`, `SectionList`, ou FlashList ou LegendList.
    - Avec `keyExtractor`, `getItemLayout` si la hauteur est fixe, `windowSize` borné.
    - Modèle interne : `CompositionChronology.tsx`.
11. **Lignes mémoïsées avec des props stables** : `useCallback` et `useMemo`, ni objet ni fonction créés en ligne.
12. **Rester compilable par le React Compiler.**
    - Pas d'écriture de ref pendant le rendu.
    - Pas d'`eslint-disable` des règles React.
    - Règles des hooks respectées.
13. **Dérivations lourdes en `useMemo`**, jamais dans le corps du rendu ni dans le JSX d'une ligne.
14. **État au plus près de son usage.**
    - La saisie, le glissé et la sélection vivent dans la ligne ou dans un sous-composant, pas dans l'écran racine.
    - Les écrans de plusieurs milliers de lignes sont découpés.
15. **Rien de coûteux par élément.**
    - Une seule racine de gestes par écran.
    - Animations de mise en page réservées aux insertions et suppressions ponctuelles.
    - Pas de `setState` dans `onLayout` ni à chaque image de défilement : utiliser des refs ou des valeurs animées.
16. **Pas de remontage forcé par une clé** ; garder les écrans montés.

### Contrôle

17. **Budget par écran** : nombre de requêtes à l'ouverture vérifié par un test en base réelle, avec un compteur comme celui du rapport précédent. Exemple : au plus 15 requêtes, indépendamment du nombre d'éléments.
18. **Mesure sur iPhone** de toute livraison qui touche une liste (Perf Monitor, temps d'ouverture), avant et après.

## Preuves et tests

- Quatre audits statiques détaillés (fichier et ligne pour chaque constat), consolidés ci-dessus.
- **Revérifiés directement par la session principale** dans le code au commit `6d4687951` :
  - `ProgramService.carouselDetails` (l.328-335) : catalogue des séances lu 2 fois par programme ;
  - `ProgramActiveCarousel.tsx:143` : `carouselDetails` appelé par programme ;
  - `CatalogueScreen.tsx:240` : ref écrite pendant le rendu ; l.288-290 : Mouvements, Séances et Programmes rechargés au focus ;
  - `CalendarWeekScreen.tsx:361-366` : `slotLevels` appelé par routine ;
  - 6 `React.memo` dans toute l'application ;
  - `reactCompiler: true` dans `app.json:83`.
- Volumes de requêtes : comptés dans le code. Le carrousel et l'Agenda ne sont pas mesurés en base réelle, contrairement au brouillon (735, mesuré).
- Aucun test applicatif lancé, aucun code modifié.

## Hypothèses non démontrées

- Les temps sur l'iPhone et la part exacte de chaque cause dans la lenteur ressentie.
- Les volumes réels (historique des exécutions, nombre de séances, de mouvements et de familles).

## Éléments non corrigés

Tout reste à corriger. Ordre proposé, du plus rentable au moins rentable :

1. Données de l'Agenda (paliers en lot).
2. Brouillon à l'ouverture.
3. Carrousel et résumés (lecture en lot, noms par projection).
4. Cache invalidé par les écritures.
5. Virtualisation et mémoïsation des catalogues.
6. Compilabilité de `CatalogueScreen` et `CompositionScreen`.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : tout le code applicatif.
- **CHANGE** : ce rapport.
- **FORBIDDEN** : toute correction sans demande de Hermann.

Classe de synchronisation : **D**, aucun comportement modifié. Les bonnes pratiques sont une proposition ; leur inscription au chapitre 12 attend la validation de Hermann.

## Vérifications restant à faire sur l'iPhone

Mesures avant et après chaque correction : ouverture de l'Agenda, de l'onglet Programmes, de la modale du programme, du Catalogue des Mouvements et des Séances, et frappe dans les recherches.

## Fichiers modifiés

- `.github/orchestration/reports/2026-12-27_AUDIT-PERF-LISTES.md`

## Commit final et état Git

Commit sur `diag/perf-listes`, fusionné dans `integration/fortime-programmes-20261211`.
