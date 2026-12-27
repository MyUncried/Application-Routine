# 2026-12-27 — PERF-TRANSITIONS-AGENDA

## Objectif

Constat de Hermann du 27/12/2026 : « la performance n'est pas au rendez-vous, et il n'y a pas des milliers d'enregistrements... j'estime à 0,8s la transition entre les écrans Routine, Historique, Agendfa par exemple ».

Il s'agit des onglets du Calendrier : Routines, Historique, Agenda et Plan.

Deux temps :
1. Mesurer séparément les trois sources possibles : le fondu, le rendu JavaScript et les lectures SQL.
2. Corriger ce qui peut l'être sans aucun changement visible.

## Branche et commit de départ

- Branche : `perf/transitions-onglets-agenda`, dans le worktree `C:\Dev\KODJO-PERF2`.
- Départ : `origin/integration/fortime-programmes-20261211` à `c9c9a6261`.

## Périmètre demandé et périmètre traité

| Demandé | Traité |
|---|---|
| Mesurer la part du fondu | Fait, par le calcul : durée et courbe lues dans le code. Jest ne joue pas les animations. |
| Mesurer le rendu JS de chaque onglet, à froid et à chaud | Fait : banc Profiler, médiane de 5 bascules. |
| Mesurer les requêtes SQL par bascule, avec et sans écriture | Fait : compteur de requêtes sur une base réelle. |
| Vérifier si les onglets sont démontés puis remontés | Oui, à chaque bascule. Non modifié, voir « Question ». |
| Vérifier si une attente bloque l'affichage | Aucune attente bloquante à chaud : l'affichage gardé sert le premier rendu. |
| Correctifs sans changement visible | Faits, voir « Modifications ». |
| Changer le fondu | Interdit sans accord : non modifié, voir « Question ». |

## Mesures

Le banc est `src/features/planning/__tests__/calendarTabSwitch.perf.test.tsx`. Il reproduit le Calendrier tel que l'application le rend (`app/(tabs)/calendar.tsx`) :
- base SQLite réelle (`node:sqlite`) ;
- services branchés comme dans `SessionServiceProvider` ;
- 30 routines, dont la moitié dans deux programmes en cycles avec paliers ;
- 20 séances ;
- 3 semaines d'historique d'exécutions.

Définitions :
- « à froid » : onglet ouvert juste après une écriture ;
- « à chaud » : rien n'a été écrit depuis la dernière visite.

Le banc donne la médiane de 5 bascules. Les deux colonnes viennent de deux passages consécutifs sur la même machine (A/B alterné) :
- avant : code de départ, avec le banc seul ;
- après : cette livraison.

| Onglet | Cache | 1er rendu avant (ms) | 1er rendu après (ms) | Tous les rendus avant (ms) | Tous les rendus après (ms) | Requêtes avant | Requêtes après |
|---|---|---|---|---|---|---|---|
| Routines | chaud | 773 | 251 | 1267 | 253 | 28 | **0** |
| Historique | chaud | 340 | 368 | 363 | 392 | 13 | **0** |
| Agenda | chaud | 666 | 667 | 891 | 891 | 13 | **0** |
| Plan | chaud | 245 | 239 | 432 | 428 | 14 | **0** |
| Routines | froid | 24 | 22 | 602 | 223 | 29 | 29 |
| Historique | froid | 24 | 22 | 350 | 333 | 162 | **45** |
| Agenda | froid | 29 | 30 | 546 | 548 | 162 | **45** |
| Plan | froid | 30 | 29 | 223 | 224 | 22 | 22 |

Lecture du tableau :
- Les valeurs Jest varient d'environ 1,5 à 2 fois d'un passage à l'autre, selon la charge de la machine. Une seconde paire de passages donne les mêmes écarts. Chiffres bruts : `perf2-ab.txt`, dans le scratchpad de la session.
- Historique, Agenda et Plan à chaud : rendu inchangé. Ces écrans sont remontés en entier à chaque bascule.
- Jest mesure seulement le travail JavaScript, en mode développement. Il n'inclut ni la mise en page ni le montage natif.

## Répartition des 0,8 s

1. **Fondu : environ 0,45 à 0,5 s. C'est la plus grosse part.**
   - Chaque bascule remonte le corps de l'onglet. Il entre avec `FADE_ENTERING`, soit `FadeIn.duration(MOTION_FADE_MS)` avec `MOTION_FADE_MS = 600` ms.
   - La courbe par défaut de Reanimated est `Easing.inOut(Easing.quad)`. L'opacité vaut 0,5 à 300 ms, 0,78 à 400 ms, 0,88 à 450 ms et 0,94 à 500 ms.
   - Le contenu n'est donc vraiment lisible qu'au bout de 450 à 500 ms, même avec un rendu instantané. Le fondu ne démarre qu'après le rendu.
2. **Rendu JavaScript : environ 0,2 à 0,4 s sur l'iPhone. C'est une estimation : l'iPhone n'a pas été mesuré.**
   - Chaque onglet est un écran distinct (`JournalScreen`, `CalendarWeekScreen`, `PlanScreen`). Il est entièrement démonté puis remonté à chaque bascule : en-tête, bande et liste.
   - Au banc (Jest, mode développement) :
     - Routines : 0,77 s, puis 0,5 s de rendus en plus après les relectures ;
     - Agenda : 0,67 s ;
     - Historique : 0,34 s ;
     - Plan : 0,25 s.
   - Le profil CPU ne montre aucun calcul métier dominant. Le coût est proportionnel au nombre d'éléments montés.
   - Ce rendu se voit comme un temps figé entre le toucher et le début du fondu.
3. **SQL : faible, mais il relançait des rendus.**
   - Sans écriture, chaque bascule relisait :
     - le catalogue des séances : 13 requêtes, sur les quatre onglets ;
     - les routines et l'historique des Routines, les programmes et les paliers : 15 requêtes de plus.
   - Ces lectures arrivaient après le premier rendu, sans le retarder. Leurs réponses refaisaient tout le rendu de la liste pendant le fondu : 0,5 s au banc pour les Routines.
   - Après une écriture, l'Agenda et l'Historique relisaient chaque séance des paliers une à une : 11 × 13 requêtes.

## Analyse historique

- `0d3dcb741` (27/12, PERF-CALENDRIER-AFFICHAGE-IMMEDIAT) a introduit l'affichage gardé (`calendarMemory`). Il a gardé la relecture au focus « comme avant » et le remontage des onglets. Son rapport, section « À clarifier », indique déjà que garder les écrans montés serait l'étape suivante.
- `a772ed5d0` (PERF-AGENDA-JOURNAL) a introduit le cache par version des lectures de l'Agenda et du Plan (`agendaRead`). Le Journal, le catalogue et les programmes n'en bénéficiaient pas.
- `5e6b6c312` (FONDU-TRANSITIONS-ECRANS, 27/12) a introduit le fondu du corps à chaque changement d'onglet (`TabbedScreen` → `ScreenTransitionFade`, 600 ms). Avant ce commit, la bascule n'avait aucun fondu.
- `2f1a7cdf7` (21/11) a posé un `eslint-disable` dans `CalendarWeekScreen`, qui empêche le React Compiler de compiler cet écran. Non modifié : risque trop élevé.
- `JournalScreen` n'était pas compilé non plus : il contenait un `try` avec un chaînage optionnel.

Attribution :
- La part du fondu est **démontrée** par le code (durée et courbe), mais n'a pas été mesurée sur l'appareil. Elle s'ajoute au temps de rendu depuis `5e6b6c312`, qui est le même jour que le constat.
- Les relectures et les rendus en trop sont **démontrés** par le banc.
- Il ne s'agit pas d'une régression d'une optimisation. Les caches existants ne couvraient pas ces lectures.

## Modifications (classe D, aucun changement visible)

1. `useSessionCatalogue` : nouvelle option `untilWrite`. Elle reprend le dernier catalogue lu tant qu'aucune écriture n'a eu lieu (`lastReadAt`), sans requête. Seuls les trois onglets du Calendrier l'utilisent. Les autres appels sont inchangés.
2. `PlanningService` : routines et exécutions liées gardées par version des écritures (`linkedReads`). Elles sont partagées par `journalData` et `agendaRead`. Le test des créneaux commencés est mémorisé par liste lue. L'état actif / terminé est toujours recalculé à l'heure de l'appel.
3. `calendarMemory.keptRead` : lecture gardée par clé (version, puis jour), avec une capacité de un par nom. Elle sert :
   - aux programmes, pour le Journal et le Plan ;
   - aux synthèses des paliers du Journal.
4. `JournalScreen` :
   - mêmes références quand les données sont identiques : même état actif / terminé, même table des programmes. Plus de nouveau rendu après la relecture.
   - le `try` sort dans `setListScrollEnabled`, hors du composant. Le React Compiler compile maintenant l'écran (`rc.js` : `JournalScreen` passe de KO à compilé).
   - liste virtualisée (`FlatList`), avec 10 lignes au premier rendu et une fenêtre de 5 écrans (règle 10). Lignes, ordre, messages et verrou de défilement sont inchangés.
5. Lecture groupée des séances des paliers (`findManyForConsultation` et `getSessionsForConsultation`), utilisée par `slotLevelsOf` dans `CalendarWeekScreen`. Les séances lues sont les mêmes qu'une à une : un test le vérifie. À froid, l'Agenda et l'Historique passent de 162 à 45 requêtes.

### PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - contenu, ordre, libellés et statuts des quatre onglets ;
  - expiration recalculée à chaque chargement ;
  - relecture après une écriture ;
  - remontage et réinitialisation de chaque onglet à chaque bascule : recherche, filtres, défilement et cartes dépliées repartent de zéro, comme avant ;
  - fondu et durées de `motion.ts` ;
  - tiroirs du Journal, glissé, verrou de défilement et messages.

  Preuve : toutes les suites existantes sont vertes, aucun test existant n'a été modifié.
- **CHANGE** (technique) : nombre de requêtes, nombre de rendus, mode de montage de la liste du Journal.
- **FORBIDDEN, respecté** : `motion.ts`, `Fade.tsx`, `TabbedScreen.tsx`, `app/(tabs)/calendar.tsx` et la navigation entre onglets sont inchangés.

## Documentation

- Classe **D** (technique) : aucun effet sur l'utilisateur, les règles métier ou les contrats.
- Règles appliquées : « Performance des listes », règles 1, 4, 10, 12 et 17, et « Affichage en un temps ».
- Aucun document normatif touché, aucun patch de registre.

## Tests

- `npx jest --maxWorkers=2 src/features/planning/__tests__ useSessionCatalogue SessionService.test SqliteSessionRepository.test programs.perfBudget TabsLayoutSearch.integration ScreenTransitionFade` : 47 suites PASS, 1 ignorée (banc sur copie de base). 561 tests PASS, aucun échec. D-714 « recette » n'a pas échoué cette fois.
- Nouveau test `calendarTabSwitch.perf.test.tsx`, 4 tests :
  - sans écriture : 0 requête par bascule, et onglet complet dès son premier rendu (`expectDisplayedInOneStep`, `warm`) pour les quatre onglets, sur deux tours ;
  - après une écriture : relecture dans le budget de 50 requêtes, puis affichage en une fois ;
  - lecture groupée des séances : mêmes séances qu'une à une, inconnue absente ;
  - banc imprimé.
- Preuve du défaut : sur le code de départ, les deux premiers tests sont **rouges**. On y relève 28 requêtes pour les Routines à chaud, et 162 requêtes, hors budget, pour l'Historique à froid.
- `npx tsc --noEmit -p .` : une seule erreur, déjà présente sur la base, dans `src/features/sessions/__tests__/CatalogueScreen.cat1.test.tsx:546`. Ce fichier n'est pas touché ; il vient de `c9c9a6261`.
- ESLint sur les 10 fichiers touchés : 0 erreur.
- `rc.js` :
  - `JournalScreen` est désormais compilé ;
  - `PlanScreen` et `useSessionCatalogue` sont compilés ;
  - `CalendarWeekScreen` reste sauté (`eslint-disable` déjà présent, inchangé).

## Question pour Hermann

🔵 **Fondu des onglets du Calendrier.** Il représente environ 0,45 à 0,5 s des 0,8 s : à 600 ms, le contenu n'est lisible qu'au bout de 450 à 500 ms. Proposition : passer le fondu des seuls onglets du haut (Calendrier, Catalogues, Profil) à 300 ms au lieu de 600 ms. Le contenu serait lisible vers 230 à 250 ms. Ce serait une exception explicite dans `motion.ts`, comme `MOTION_MORPH_MS`.

🔵 **Garder montés les onglets déjà visités.** Le retour sur un onglet ne coûterait alors presque plus de rendu : environ 0,25 à 0,67 s au banc pour l'Agenda et l'Historique. Mais chaque onglet garderait sa recherche, ses filtres, son défilement et ses cartes dépliées au lieu de repartir de zéro. C'est un changement visible, donc il n'a pas été fait.

## À vérifier sur iPhone (Routine BMAD)

- Routines ↔ Historique ↔ Agenda ↔ Plan, sans rien modifier : même contenu qu'avant. Le temps figé entre le toucher et le fondu doit être plus court, surtout sur les Routines.
- Routines, liste longue :
  - défilement jusqu'en bas, sans trou ;
  - glisser une carte : la liste reste figée ;
  - déplier et replier une carte : tiroir identique ;
  - messages « aucune routine » et « aucun résultat ».
- Après une séance faite, ou une routine modifiée : les onglets se mettent à jour, complets en une fois. Les paliers de l'Agenda et de l'Historique gardent les mêmes valeurs dans le détail déplié.

## Hypothèses non démontrées

- La répartition sur l'iPhone (fondu, rendu natif, mode développement de Hermes) est estimée, pas mesurée.
- Hypothèse héritée : toute écriture passe par `ExpoDatabase`, qui fait avancer la version. Une écriture qui n'y passerait pas laisserait le catalogue et le Journal à jour seulement à l'écriture suivante.

## Fichiers modifiés

- `src/domain/sessions/SessionRepository.ts`
- `src/infrastructure/database/repositories/SqliteSessionRepository.ts`
- `src/features/sessions/SessionService.ts`
- `src/features/sessions/useSessionCatalogue.ts`
- `src/features/planning/PlanningService.ts`
- `src/features/planning/calendarMemory.ts`
- `src/features/planning/JournalScreen.tsx`
- `src/features/planning/PlanScreen.tsx`
- `src/features/planning/CalendarWeekScreen.tsx`
- `src/features/planning/__tests__/calendarTabSwitch.perf.test.tsx` (nouveau)
- `.github/orchestration/reports/2026-12-27_PERF-TRANSITIONS-AGENDA.md` (ce rapport)

## Commit final et état Git

Un commit sur `perf/transitions-onglets-agenda`. Rien n'est poussé ni fusionné.

Note de procédure : un `sed -i` a été lancé par erreur sur `PlanScreen.tsx`, alors que la consigne l'interdit. Le fichier a aussitôt été restauré depuis sa copie, puis l'édition a été refaite en Python. Le contenu final est vérifié : CRLF, aucun `\r\r\n`.
