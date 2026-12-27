# 2026-12-27 — PERF-CALENDRIER-AFFICHAGE-IMMEDIAT

## Objectif

Constat (vidéos iPhone de Hermann du 27/12/2026, onglet Calendrier, onglets du haut Routines · Historique · Agenda · Plan) :

1. écran vide à chaque changement d'onglet (Routines → Historique environ 0,35 s ; Historique → Routines environ 0,4 s, compteurs « Actives 20 · Terminées 40 » compris ; Routines → Agenda environ 0,15 s) ;
2. affichage en deux temps : « · Palier 1/3 » (Historique), ligne des exercices des routines (Routines), ligne « Préparation renfo haut du corps › Charge 1 » (Agenda) ajoutés 0,5 à 0,7 s après les cartes, qui bougent.

Décision de Hermann du 27/12/2026 (classe B). Question : « quand les données sont en mémoire, l'onglet s'affiche aussitôt, complet, sans écran vide ; paliers et détails sont calculés avant l'affichage, et non ajoutés ensuite […] Je lance cette correction pour les Routines, l'Historique, l'Agenda et le Plan ? » ; réponse : « oui ».

## Branche et commit de départ

- Branche : `perf/calendrier-affichage-immediat` (worktree `C:\Dev\KODJO-PERF-CAL`).
- Départ : `origin/integration/fortime-programmes-20261211` à `0b7ac6137`.

## Périmètre demandé / traité

| Écran | Données en mémoire : complet au premier rendu | Un seul temps (vraie lecture) |
|---|---|---|
| Agenda | Fait (cartes, paliers, bas de carte « programme › phase », zones) | Fait |
| Historique | Fait (même affichage gardé que l'Agenda : mêmes données) | Fait |
| Routines (Journal) | Fait (cartes, compteurs, groupes de programmes, exercices, palier) | Fait |
| Plan | Fait (bandes de programmes, lignes de routines, cases) | Fait |

Non fait : rien du périmètre. Navigation entre onglets inchangée (écrans distincts remontés à chaque changement, `app/(tabs)/calendar.tsx`) : l'affichage gardé suffit à supprimer l'écran vide, voir « À clarifier ».

## Cause de l'affichage en deux temps

- **Écran vide** : chaque onglet est un écran distinct, remonté à chaque changement (`calendar.tsx` rend `JournalScreen`, `PlanScreen` ou `CalendarWeekScreen` selon la vue). Tous démarraient sur des états vides ; les caches existants (`agendaRead` par version, `ReadUntilWrite`) ne livrent qu'une promesse, résolue après le premier rendu. Le Journal et le Plan relisaient en outre le catalogue des séances depuis « loading » (sans `fromLastRead`).
- **Agenda / Historique** : les cartes étaient rendues dès la lecture des créneaux ; les paliers étaient calculés **par un effet après ce rendu** (`useEffect` sur `routines`/`occurrences`, cache dans un `useRef` perdu à chaque remontage, donc recalcul complet à chaque changement d'onglet), puis le bas de carte (`cardPrograms`) par un second effet ; d'où « · Palier N/M » et « programme › phase » ajoutés ensuite.
- **Routines** : les routines étaient rendues à la lecture de `journalData` ; les noms et la ligne des exercices viennent du catalogue des séances, relu à chaque montage depuis « loading » ; les programmes (groupes) et les synthèses de paliers arrivaient par deux autres lectures indépendantes (`listPrograms`, effet `summariesFor`).
- **Plan** : programmes et créneaux arrivaient par deux lectures indépendantes, et le catalogue (noms) par une troisième.

Analyse historique : cache des paliers en `useRef` et effets de complément introduits par D-714 (`2c09dc1ac`, 26/12) puis repris en lot par PERF-AGENDA-JOURNAL (27/12) ; état initial vide inconditionnel d'origine (avant les caches). Attribution : démontrée par lecture du code ; ce n'est pas une régression de l'optimisation précédente, c'est un comportement d'origine que les caches n'exploitaient pas au montage (même analyse que PERF-MOUVEMENTS-AFFICHAGE-IMMEDIAT).

## Modifications

- `calendarMemory.ts` (nouveau) : `DisplayMemory` — affichage complet gardé par clé `version des écritures | jour | paramètres`, portée = service de planification (`WeakMap`), capacité bornée (LRU) : Agenda/Historique 4 fenêtres, Plan 4 semaines, Journal 1. Sans version (`null`, doubles de test) : rien n'est gardé.
- `PlanningService.writeVersionKey()` : version courante, telle que `agendaData` la rend.
- `CalendarWeekScreen` : états initiaux pris dans l'affichage gardé pour la fenêtre ouverte ; chargement = `agendaData` puis, **avant tout `setState`**, paliers (`slotLevelsOf`, même calcul qu'avant, sorti de l'effet) et bas de carte (`cardProgramsOf`), puis un seul lot de `setState`. Cache des paliers déplacé au niveau du module, par service des programmes (capacité 1 : version + jour courants), partagé Agenda/Historique ; un créneau en cours de calcul est **attendu** par un autre chargement (plus d'affichage partiel). `cardPrograms` gardé pour la version + programmes demandés. Zones des cartes : `useBodyZonesReferential(0, true)` (zones déjà lues dès le premier rendu). Le détail déplié reste composé au dépli (`levelTreeOf`, F05 conservé).
- `JournalScreen` : catalogue `fromLastRead` ; états initiaux pris dans l'affichage gardé ; chargement = `journalData` + `listPrograms` + `summariesFor` puis un seul lot ; cartes, compteurs et messages montrés quand routines **et** catalogue sont lus (`ready`).
- `PlanScreen` : catalogue `fromLastRead` ; états initiaux pris dans l'affichage gardé pour la semaine ; programmes lus à l'arrivée (inchangé) mais **attendus** par le chargement de la semaine ; tableau et message « semaine vide » montrés une fois le catalogue lu.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : contenu, ordre, libellés, statuts des cartes ; calculs des paliers (`slotLevelsFor`, `summariesFor` inchangés, même dérivation) ; expiration (état recalculé à chaque chargement, jour dans toutes les clés) ; relecture au focus et après une écriture, affichage précédent conservé pendant la relecture ; défilement, jour tenu en tête, sélection du jour, « Aujourd'hui », prolongement de la liste ; détail déplié composé au dépli ; navigation entre onglets ; animations (aucun fondu ajouté ni retiré).
- **CHANGE** : état initial des quatre onglets quand les données sont en mémoire ; moment d'affichage (une fois tout prêt) lors d'une vraie lecture.
- **FORBIDDEN** (travail parallèle) : `TabbedScreen.tsx`, `Fade.tsx`, `app/(tabs)/_layout.tsx`, `CatalogueScreen.tsx` — non touchés.

Démonstration PRESERVE : suites existantes vertes (ci-dessous), aucun test existant modifié.

## Budget de requêtes

- Chargement à froid : inchangé (mêmes lectures ; `agendaLoad.perf.test.ts` vert, budget ≤ 20 et invariance 10/40 routines).
- Changement d'onglet sans écriture : **meilleur** — Agenda/Historique : 0 requête pour les paliers (avant : recalcul complet à chaque remontage, le cache était dans l'écran, environ 17 requêtes au banc) et 0 pour `cardPrograms` (avant : relu à chaque remontage) ; `agendaData` déjà à 0. Routines et Plan : inchangés (relecture au focus comme avant).
- Mesures sur iPhone : non réalisées (Hermann).

## Documentation (classe B)

Registre (chapitre 07) présent uniquement sur `origin/docs/programmes-paliers-reconciliation-20261210` : patch **préparé, non appliqué** `_bmad-output/PERF-CALENDRIER-AFFICHAGE-IMMEDIAT/integration-documentaire-registre.patch`, nouvelle entrée **D-725** [D-724 → D-725 : collision de numéro, 27/12] (citation de la question et de la réponse, règle, inchangés, choix technique). Vérifié : `GIT_INDEX_FILE=<temp> git read-tree origin/docs/programmes-paliers-reconciliation-20261210` puis `git apply --cached --check` : OK. Aucune formulation contraire trouvée dans le registre (recherche ciblée : « écran blanc », « temps de décalage », « en deux temps », « ajouté ensuite »). D-721 à D-723 étant pris par des patchs en attente, les entrées s'ajoutent toutes en fin de fichier : l'ordre d'application pourra demander un ajustement de contexte (technique). Code : citation de la décision et date dans les commentaires ; règles remplacées annotées `[… — remplacé]`.

## Tests

- `npx jest --maxWorkers=2 src/features/planning/__tests__/calendarAffichageImmediat.test.tsx` (nouveau) : 4/4 PASS — pour l'Agenda, l'Historique, les Routines et le Plan : cache froid (rien d'affiché tant que paliers / programmes sont retenus, puis complet en une fois), cache chaud (complet au premier rendu, avant toute lecture : palier, bas de carte, compteurs, exercices, groupe, bandes), après une écriture (pas d'affichage gardé, relecture puis complet) ; Agenda : aucun recalcul des paliers ni relecture des programmes au remontage.
- `npx jest --maxWorkers=2 src/features/planning/__tests__` : 39 suites ; tout PASS sauf `CalendarWeekScreen.integration` « D-714 recette 1 » (instable connu, voir ci-dessous).
- `npx jest --maxWorkers=2 CalendarWeekScreen.integration ExecutionScreen.pre10 RoutineLevelsSheet CatalogueScreen.r0611 FloatingCreateButton TabbedScreen TabsLayoutSearch.integration` : 163 PASS, 2 FAIL = D-714 « recette 1 » et « recette 3 ». **Instables sous charge, déjà avant cette livraison** (rapport PERF-AGENDA-JOURNAL : échec 3/3 sur la base, dépendance au nombre de `setImmediate` de `flush`). Lancés seuls (`-t recette`) : 9/9 PASS. Non « corrigés ».
- `npx tsc --noEmit -p .` : OK.
- ESLint sur les fichiers modifiés et le test : aucune erreur.
- Compilateur React (`rc.js`, non modifié) : résultat identique à la base pour `CalendarWeekScreen` (1 fonction compilée, écran sauté pour un `eslint-disable` préexistant), `JournalScreen` (1, écran sauté : `try/catch` préexistant) et `PlanScreen` (2, compilé).

## Hypothèses non démontrées

- L'écran vide de 0,15 à 0,4 s vient bien du remontage sur états vides (démontré dans le code) ; la disparition sur iPhone reste à constater.
- Hypothèse héritée : la version des écritures ne voit que les écritures passant par `ExpoDatabase` (aucune autre connue) ; une écriture hors de cette classe laisserait un onglet sur son affichage gardé jusqu'à la relecture du focus, qui le met à jour.

## À vérifier sur iPhone (Routine BMAD)

- Routines ↔ Historique ↔ Agenda ↔ Plan, sans rien modifier : onglet affiché aussitôt, complet (compteurs, exercices, paliers, « programme › phase », bandes du Plan), sans écran vide ni carte qui bouge.
- Première ouverture après lancement, ou après une modification (séance faite, planification, paliers) : court chargement, puis l'onglet complet d'un coup.
- Le lendemain (application restée ouverte) : statuts manqué / expiré à jour.
- Détail déplié : valeurs du palier identiques à avant.

## À clarifier

- **Navigation** : les onglets restent des écrans distincts remontés à chaque changement (non modifié, consigne). L'affichage gardé supprime l'écran vide ; si un reste de saccade était constaté sur iPhone, garder les écrans montés serait l'étape suivante (changement de navigation, à décider).
- **Premier affichage à froid un peu plus tardif** : lors d'une vraie lecture, les cartes attendent désormais leurs paliers, bas de cartes et le catalogue (règle « un seul temps ») ; l'affichage précédent reste en place pendant une relecture. Conforme à la décision ; à confirmer à l'usage.

## Fichiers modifiés

- `src/features/planning/calendarMemory.ts` (nouveau)
- `src/features/planning/PlanningService.ts`
- `src/features/planning/CalendarWeekScreen.tsx`
- `src/features/planning/JournalScreen.tsx`
- `src/features/planning/PlanScreen.tsx`
- `src/features/planning/__tests__/calendarAffichageImmediat.test.tsx` (nouveau)
- `_bmad-output/PERF-CALENDRIER-AFFICHAGE-IMMEDIAT/integration-documentaire-registre.patch` (nouveau, préparé non appliqué)
- `.github/orchestration/reports/2026-12-27_PERF-CALENDRIER-AFFICHAGE-IMMEDIAT.md` (ce rapport)

## Commit final et état Git

Commit unique sur `perf/calendrier-affichage-immediat` (hash communiqué dans le compte rendu) ; rien de poussé ni fusionné ; worktree propre après commit.

## Renumérotation du 27/12/2026 (mission FILTRES-REFERENTIELS-RECETTE)

[D-724 → D-725 : collision de numéro, 27/12] D-724 est pris par les arbitrages des filtres des catalogues en pastilles (patch `_bmad-output/FILTRES-CATALOGUES-PASTILLES/integration-documentaire-registre.patch`). L'entrée de ce chantier devient **D-725** dans le patch préparé ; le titre porte l'annotation datée. Le message du commit `0d3dcb741` cite encore « D-724 » : l'historique Git n'est pas réécrit. Le code de ce chantier ne cite pas le numéro.

- `integration-documentaire-registre.patch` (cible `origin/docs/programmes-paliers-reconciliation-20261210`) : `git apply --cached --check` sur index temporaire, OK.
- `integration-documentaire-registre.apres-D724-filtres.patch` : même entrée D-725, ajoutée en fin de registre pour la branche `origin/feat/composition-formats-rail-20261221`, après le patch D-724 et le patch FILTRES-REFERENTIELS-RECETTE. Les deux branches documentaires ont divergé : le contexte du premier patch (D-720, « Exemples à −50 % ») n'existe pas sur la seconde. Vérifié sur index temporaire (D-724, puis FILTRES-REFERENTIELS-RECETTE, puis ce patch) : OK.
