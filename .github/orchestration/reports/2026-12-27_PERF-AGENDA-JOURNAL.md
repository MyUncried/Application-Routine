# 2026-12-27 — PERF-AGENDA-JOURNAL

## Objectif

Demande de Hermann du 27/12/2026 (réponse « Oui » à « Je commence les corrections dans cet ordre, et j'inscris les bonnes pratiques comme règle permanente du projet ? ») : priorité 1 de l'audit `2026-12-27_AUDIT-PERF-LISTES.md` (Agenda) et défauts du même domaine (Historique, Plan, Journal, Planifier, rappels), plus les constats F02 (Planifier), F04 (Agenda), F05 et F11 de l'audit indépendant `2026-12-27_AUDIT-PERFORMANCE-ECRANS-LISTES.md` (commit `6c1bc9069`). Supprimer les lectures par élément et les relectures inutiles **sans changer aucun comportement ni rendu visible**.

## Branche et commits

- Branche : `perf/agenda-journal` (worktree `C:\Dev\KODJO-PERF-AGENDA`).
- Départ : `4df4ad3c2` (`origin/integration/fortime-programmes-20261211`).
- Intégration fusionnée en cours de mission (demande du coordinateur, mécanisme commun de version des écritures) : `52e5fa1bb` (merge `1360a09ff`).
- Commit final : voir la réponse de livraison (commit contenant ce rapport).

## Périmètre

Demandé : points 1 à 7 du brief + compléments F02, F04, F05, F11 et nuances 5.1/5.2 de l'audit indépendant.

Traité : tout, sauf la virtualisation de l'Agenda (F04, « À clarifier ») et le bornage SQL de `listForAgenda` (non fait, voir plus bas).

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : textes, étiquettes « Palier N/M », valeurs des détails dépliés, ordre et état des cartes (à venir, manquée, expirée, supprimée, archivée), sélection du jour, bandeau, défilement, ancrage, animations, `ScrollView` de l'Agenda, primitives natives, logique de programmation des rappels, `PlanningService.periodDone`/`periodSessionsFor`, `RoutineLevelService.summary`/`editor`/`slotLevels` (code inchangé), `withDraft` (ProgramService).
- **CHANGE** : chemins de lecture (lots, cache par version des écritures), moment de composition des arbres du détail, nombre d'états React mis à jour pendant la mise en page.
- **FORBIDDEN** : ProgramService/ProgramSheetScreen/carrousel, catalogues Mouvements/Séances, toute règle métier.

Vérification PRESERVE : tests d'équivalence en base réelle (ancien calcul conservé comme référence) et suites existantes (voir « Preuves »).

## Constats et modifications

### 1. Paliers de l'Agenda et de l'Historique (cause principale)

Avant : `slotLevels` par routine de programme — routine relue deux fois, historique global lu trois fois, `levels.load` (5 SELECT) deux fois, calendrier, une requête `occurrenceLevel` par créneau commencé, puis `getSessionForConsultation` par séance.

Après :
- `SqliteRoutineLevelRepository.loadMany` / `executionLevelsMany` / `occurrenceLevelsMany` (`IN (…)`, même construction d'état que `load`, extraite dans `levelStateOf`) ; `SqliteProgramRepository.calendarVersionsMany`.
- `RoutineLevelService.prefetched` : le même service servi depuis ces lectures en lot, les routines et l'historique **déjà lus par `agendaData`**, chaque Mouvement résolu une fois. `slotLevelsFor` et `summariesFor` appellent **le code inchangé** de `slotLevels`/`summary` sur ce service : même dérivation pour l'étiquette et le détail (palier figé au lancement, date du créneau, projection future).
- Calculs en mémoire routine après routine (pas de promesse par élément en parallèle).
- Écran : cache par `version des écritures | jour` ; seuls les créneaux nouveaux (semaines ajoutées) sont calculés et fusionnés (équivalence démontrée par test) ; séances lues une fois par version ; l'affichage précédent reste pendant le calcul.
- F05 « différer les arbres repliés » : l'arbre du détail (`applyLevelToStructure` + `reduceVolume` + `projectSessionTree`) n'est plus composé pour tous les créneaux au chargement, mais au dépli (`levelTreeOf`), avec les mêmes règles. Les séances restent lues d'avance (pas d'attente ni d'affichage intermédiaire au dépli).

### 2. Relectures au focus et à l'ajout de semaines

- `PlanningService.agendaData` garde routines, liens et Exécutions lus tant que la version des écritures est inchangée. Version : mécanisme commun `src/shared/utils/writeVersion.ts` (perf/catalogues, incrémenté par toute écriture passant par `ExpoDatabase`, après `COMMIT`). Mon premier compteur (`total_changes()` + `data_version`, une requête) a été retiré au profit du mécanisme commun : un seul mécanisme, et 0 requête au focus.
- Les états temporels (expiration, statut manqué) sont **recalculés à chaque chargement** avec l'heure courante ; le cache des paliers a le jour dans sa clé.
- Ajout de semaines : les lectures sont reprises du cache ; seuls les instantanés des Exécutions de la nouvelle période sont lus (cache existant) ; paliers calculés seulement pour les créneaux nouveaux.

### 3. Développement des occurrences (`inRange`, traces)

Bornage strict non retenu : l'expiration dépend du créneau suivant, la numérotation, les fréquences « une fois sur N », les rangs et les exécutions déplacées dépendent du passé. Le développement complet est **mémoïsé par routine lue + historique lu** (`WeakMap`, mêmes objets ⇒ même résultat) ; `withExpiry` reste recalculé. `listForAgenda` : non borné (le bornage changerait `allExecutions` utilisé par les cartes « Hors planification » et le Plan) ; il n'est plus relu qu'après une écriture. Aucun index ajouté, aucune migration.

### 4. Journal

- `summary` par routine → `summariesFor` sur les routines et Exécutions de `journalData`.
- `routineProgress` calculé une fois par chargement (`useMemo`), historique regroupé par routine (même résultat, testé).
- `ExercisesLine` : mesures en ref, un seul `setState` quand toutes les mesures sont connues (et à chaque mesure qui change) ; même ligne affichée.

### 5. Rendu de l'Agenda

- Sections : chaque jour composé une fois tant que ce qu'il lit ne change pas (`sectionOf`) ; le montage progressif ne recompose plus tous les jours déjà dessinés à chaque image.
- Hauteurs des sections en ref ; seule la hauteur de la dernière section (réserve basse) est un état, mise à jour en `useLayoutEffect` (avant affichage).
- `onScroll` : déjà gardé (`setSelectedDay`/`setMonday` seulement si le jour ou la semaine de tête change) ; inchangé.
- Virtualisation : non faite, voir « À clarifier ».

### 6. Plan et Planifier

- Plan : programmes lus à l'arrivée sur l'écran seulement, plus à chaque semaine glissée ; routines/Exécutions par le cache de `agendaData`.
- Planifier (F02) : `useEffect` et `useFocusEffect` gardés (les tests d'écran neutralisent `useFocusEffect` ; le retour de la matrice doit relire), mais une demande identique en cours est **partagée** : la synthèse (lue dans le brouillon depuis le programme, rejeu de `withDraft`) n'est plus calculée deux fois à l'ouverture. `withDraft` non modifié.

### 7. Rappels

- `refreshReminders` lance la reprogrammation sans la faire attendre (erreurs journalisées) ; la sérialisation reste celle du programmateur. Couvre aussi les `await` de `ProgramService` sans modifier ce fichier. `remindersSettled()` ajouté pour les tests.
- `ReminderScheduler.activeSessions` : noms et catégories des séances actives d'une seule lecture du catalogue (au lieu de deux). Logique de programmation inchangée.

### 8. Exécution (F11)

`ExecutionService.sessionTitle` : nom d'une séance du parcours tel que `prepare` le donnait (nom de l'instantané d'exécution ; absente ou non lançable : vide), sans plan compilé ni projection. `ExecutionScreen` l'utilise pour l'écran de départ du parcours.

## Mesures (base réelle `node:sqlite`, `agendaLoad.perf.test.ts`)

Scénario : moitié des routines dans deux programmes en cycles (3 paliers, schéma D-719), un créneau commencé chacune, fenêtre de 2 semaines. Services seuls (hors catalogue des séances, `cardPrograms` et lectures de séances par l'écran).

| Chargement | 10 routines | 40 routines |
|---|---|---|
| Agenda, avant (`slotLevels` par routine) | 159 requêtes, 243 lignes, 19–22 ms | 609 requêtes, 1 863 lignes, 79–109 ms |
| Agenda, après | 17 requêtes, 80 lignes, 13–25 ms | 17 requêtes, 305 lignes, 38–44 ms |
| Agenda, focus sans écriture | 0 requête | 0 requête |
| Journal (paliers), avant | 70 requêtes, 85 lignes | 280 requêtes, 640 lignes |
| Journal (paliers), après | 8 requêtes, 37 lignes | 8 requêtes, 142 lignes |

Budget fixé dans le test : ≤ 20 requêtes, et égalité 10 ↔ 40 routines. Les lignes lues restent proportionnelles aux données réellement affichées (paliers des routines concernées). Restant proportionnel : une lecture `getSessionForConsultation` par **séance distincte** ayant des valeurs de palier (pas par créneau ni par routine), une fois par version des écritures ; une lecture groupée des séances relève du catalogue des Séances (autre agent).

## Analyse historique

| Mécanisme | Commit | Attribution |
|---|---|---|
| Paliers par routine dans l'Agenda/Historique | `2c09dc1ac` (D-714, 26/12) | Introduction démontrée (audit) ; part dans la lenteur ressentie plausible, non mesurée sur iPhone |
| Relecture complète à chaque focus / semaine | antérieure (constat C, 20/11) | Démontrée dans le code |
| `routineProgress` dans le rendu | D-695 (13/12) | Démontrée dans le code |
| Tests D-714 « recette 1 » et « recette 3 » instables | antérieure à cette mission | **Démontré** : échouent 3 fois sur 3 sur `4df4ad3c2` et sur `52e5fa1bb` sans mes modifications (dépendance au nombre de `setImmediate` de `flush`) ; passent par intermittence avec cette livraison |

## Classe de synchronisation

**D — technique.** Aucun comportement, texte, règle ni contrat utilisateur modifié. Aucun document ni patch du registre (aucune règle touchée).

## Preuves et tests

- `npx jest --maxWorkers=2 src/features/planning/__tests__/agendaLoad.perf.test.ts` : 5/5 PASS (budget, invariance 10/40, équivalence données/paliers/synthèses/avancement, fusion des semaines ajoutées, invalidation après écriture).
- `npx jest --maxWorkers=2 src/features/planning/__tests__ src/features/programs/__tests__/{routineLevels.persistence,levelSchedule.d713.persistence,cycleSchema.d719.persistence,cycleSchema.d719.recette2712,cycleLevels.d711.persistence,cycleAttach.recette2612,programLot1.persistence}.test.ts src/features/programs/__tests__/ProgramScreens.test.tsx src/features/execution/__tests__/{ExecutionScreen.chain,ExecutionScreen.pre10}.test.tsx src/features/execution/__tests__/{ExecutionService.pre10,ExecutionService.levels}.test.ts src/infrastructure/database/__tests__/agendaExecutions.test.ts` : 51 suites, 605 PASS, 1 ignoré ; seul échec : un des deux tests D-714 instables décrits ci-dessus (la suite `CalendarWeekScreen.integration` passe 46/46 au lancement suivant).
- `npx tsc --noEmit -p .` : OK.
- ESLint sur les fichiers modifiés : aucune erreur ajoutée (4 erreurs préexistantes dans `ExecutionScreen.tsx` l.2183-2222, identiques à la base).
- Tests ajustés : doubles de `CalendarWeekScreen.integration` (`slotLevelsFor`) et `JournalScreen.integration` (`summariesFor`).

## Constats de l'audit indépendant

| Constat | Statut | Preuve |
|---|---|---|
| F02 (Planifier : `loadLevels` doublé, rejeu du brouillon) | **Partiel** : demande identique en cours partagée ; les deux déclencheurs restent (les tests d'écran neutralisent `useFocusEffect`) | `PlanningScreen.tsx` (`levelsRequest`) ; suites PlanningScreen PASS |
| F02 (catalogues au focus) | Non applicable (autre agent) | — |
| F04 Agenda (jours montés dans la `ScrollView`) | **Restant** — « À clarifier » | coût réduit : sections composées une fois, hauteurs en ref |
| F04 Journal (liste `ScrollView`) | **Restant** (hors demande de ce lot ; même analyse à faire) | — |
| F05 (paliers Agenda/Journal, contexte partagé, arbres repliés, fenêtres) | **Corrigé et vérifié** pour les paliers, le Journal et les arbres ; **partiel** pour les fenêtres (développement mémoïsé, pas borné ; `listForAgenda` non borné mais relu seulement après écriture) | `agendaLoad.perf.test.ts` |
| F11 (parcours : `prepare` pour les noms) | **Corrigé**, vérifié par les suites ExecutionScreen.chain/pre10 | `ExecutionService.sessionTitle` |

## Hypothèses non démontrées

- Gain ressenti sur iPhone (non mesurable ici ; les durées `node:sqlite` ne remplacent pas l'appareil).
- Le compteur commun ne voit que les écritures passant par `ExpoDatabase` : une écriture hors de cette classe (aucune connue) ne rafraîchirait pas l'Agenda au focus.

## Éléments non corrigés / hors périmètre

- Virtualisation de l'Agenda (À clarifier).
- Lecture groupée des séances (`getSessionForConsultation` par séance distincte) : catalogue des Séances.
- `ProgramService.cardPrograms` (bas de carte) et `useSessionCatalogue` au focus : autres agents.
- Erreur interne de compilation d'un plan pour une séance « lançable » : avant, elle faisait échouer la lecture de **tous** les noms du parcours ; désormais le nom s'affiche (cas d'erreur seulement).

## À clarifier

**Virtualisation de l'Agenda (F04).** Faisable seulement avec des pertes probables, donc non faite :
- `selectDay`, « Aujourd'hui », le changement de semaine et le jour tenu en tête utilisent les positions mesurées (`onLayout`) de chaque section ; une `FlatList`/`SectionList` démonte les jours hors fenêtre, leurs positions disparaissent. `scrollToIndex` exige `getItemLayout` (hauteurs variables : cartes dépliées, parcours) ou un repli approximatif (`onScrollToIndexFailed`) qui produit des sauts visibles.
- L'ajout des semaines précédentes repose sur `maintainVisibleContentPosition` ; la réserve basse suit la hauteur réelle de la dernière section ; le jour de tête au défilement lit les positions de toutes les sections dessinées.
- Le verrou des actions glissées (`setNativeProps({ scrollEnabled })`) et `SwipeActionsRow` par carte doivent être revalidés dans des cellules recyclées.
Recommandation : un lot dédié, une `FlatList` par jour avec cache des hauteurs mesurées et estimation pour les jours jamais montés, puis validation sur iPhone (sélection du jour, Aujourd'hui, semaines précédentes, réserve basse, glisser) ; à défaut, plafonner les jours montés autour de la vue. Décision de Hermann : lancer ou non ce lot.

## Vérifications sur iPhone (Routine BMAD)

- Agenda et Historique : étiquettes « Palier N/M » et valeurs du détail déplié identiques à avant, dont créneau commencé (palier figé), créneau manqué passé, semaine allégée sans palier.
- Retour sur l'Agenda après une séance faite, une planification modifiée ou des paliers modifiés : la liste est à jour.
- Agenda ouvert la veille et repris le lendemain / après l'heure d'un créneau : statut manqué ou expiré à jour.
- Rappels toujours programmés après un enregistrement (notification reçue).
- Départ d'un parcours : noms des séances affichés.
- Fluidité (montage, défilement, ajout de semaines) : contrôle de Hermann.

## Fichiers modifiés

- `src/domain/planning/RoutineLevelRepository.ts`
- `src/infrastructure/database/repositories/SqliteRoutineLevelRepository.ts`
- `src/infrastructure/database/repositories/SqliteProgramRepository.ts`
- `src/features/programs/RoutineLevelService.ts`
- `src/features/planning/PlanningService.ts`
- `src/features/planning/ReminderScheduler.ts`
- `src/features/planning/CalendarWeekScreen.tsx`
- `src/features/planning/JournalScreen.tsx`
- `src/features/planning/JournalRoutineCard.tsx`
- `src/features/planning/PlanScreen.tsx`
- `src/features/planning/PlanningScreen.tsx`
- `src/features/execution/ExecutionService.ts`
- `src/features/execution/ExecutionScreen.tsx`
- `src/features/sessions/SessionServiceProvider.tsx`
- `src/features/planning/__tests__/agendaLoad.perf.test.ts` (nouveau)
- `src/features/planning/__tests__/CalendarWeekScreen.integration.test.tsx`
- `src/features/planning/__tests__/JournalScreen.integration.test.tsx`

## Incident de procédure

Un `sed -i` (interdit par le brief) a été lancé une fois sur `JournalRoutineCard.tsx` pour un import ; il a converti le fichier en LF. Fins de ligne CRLF restaurées aussitôt par script Python et vérifiées (diff limité aux lignes voulues).

## État Git

Voir la réponse de livraison (branche `perf/agenda-journal`, non poussée, rien fusionné dans l'intégration).
