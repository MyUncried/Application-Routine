# 2026-12-10 — PROGRAMME-PALIERS-PLAN-V2 — Plan de développement : programmes, phases, repos, paliers

## Mission

- **Identifiant** : PROGRAMME-PALIERS-PLAN-V2, révision 2 (réponse à `[ChatGPT] PLAN_CHANGES_REQUESTED`, constats F01 à F13).
- **Objectif** : réviser le plan de développement, consolider dans les documents normatifs les arbitrages déjà rendus, puis s'arrêter en `PLAN_READY_FOR_REVIEW`. Aucun code avant `PLAN_APPROVED`.
- **Demandes** : Hermann, 10/12/2026 (« Tu peux passer au plan de développement ») ; revue ChatGPT du 10/12/2026, rapport `.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2-REVUE-INDEPENDANTE.md` (branche de preuve `docs/revue-plan-programmes-paliers-v2-20261210`, commit `bb47054f`, non fusionnée ici), sur le candidat `f25fbec6`.
- **Remplace** : le plan du 10/12 (`2026-12-10_PROGRAMME-PALIERS-PLAN.md`, branche `plan/programmes-phases-paliers-20261210`, commit `9dc0d1a4`), conservé sur sa branche.
- **Branche** : `plan/programmes-paliers-20261210-v2`, créée depuis `main` = `a8f26feb` ; `main` inchangé au moment de la révision (vérifié par `git fetch`).

## Référentiel

**Décisions** (registre, chapitre 07) : D-628 à D-635 et D-668 à D-672. En cas de conflit, la règle la plus récente l'emporte : D-633 sur D-628 à D-632, D-670 sur le décalage en bloc de D-633.

**Documents :**
- `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md` : placement des repos, phases, mutations M1 à M8, P1 à P9 validées, exemples E1 à E4 ;
- `docs/KODJO-Programme-bornage-routines-2026-12-10.md` : matrice B01 à B24, O1/O2/O3/O6 (validés par D-669 A11) ;
- `docs/KODJO-Paliers-reconciliation-2026-12-10.md` : règles retenues des paliers, § 2.1 à 2.9 ;
- chapitre 13 : CE-PROG-02-C (écran du programme) et CE-PROG-04 (matrice).

**Figma** (lecture seule) : PROG 13, 16 à 21 ; PROG 14 et 14b ; planification avec paliers.

**Revues** : revue indépendante documentaire (`75bd7c10`, constats B01–B06, I01–I08, M01–M02, scénarios C01–C22) ; revue du plan v2 (`bb47054f`, constats F01–F13).

## Réponse aux constats F01 à F13

| Constat | Réponse | Où dans ce plan | État |
|---|---|---|---|
| F01 Calendrier historique | Calendrier **versionné par date d'effet** : chaque modification du réglage (repos, périodes, durée, phases) crée une version qui ne s'applique qu'à partir de sa date d'effet ; un jour est toujours calculé avec la version en vigueur ce jour-là. Invariant testé : la projection d'une nouvelle version est identique à l'ancienne sur tous les jours antérieurs à sa date d'effet. | § T1 ; Lot 1 ; Migration (lot 1) ; Tests F01 | Corrigé |
| F02 Repos dans les occurrences | Règle appliquée **une seule fois**, dans `collectOccurrences`, sur la **date effective**, après résolution des exceptions ; le rang de rotation n'est pas modifié ; les occurrences commencées ne sont jamais filtrées ; une occurrence déplacée à la main ou un créneau ajouté à la main peut être posé sur un repos (AR-2, AR-3, arbitrés). Contexte transmis par un champ de donnée de la routine, rempli à un seul point de chargement. | § T2 ; Lot 1 ; Tests F02 ; Ambiguïtés | Corrigé |
| F03 Numéros de migration | Inventaire fait : la chaîne 46–49 est **commune** (mêmes fichiers) à toutes les branches concurrentes. Protocole de coordination avant chaque migration et avant fusion ; renumérotation seulement d'une migration non fusionnée. | § T4 ; Risques | Corrigé |
| F04 Modifications atomiques | Brouillon en mémoire → projection pure des conséquences → confirmations → **une transaction SQLite** (`withExclusiveTransactionAsync`, déjà utilisé par le catalogue) → rappels reconstruits **après** validation, hors transaction. Interfaces lot 1 → lot 2 et comportement entre deux PR définis. | § T3 ; table des lots ; Tests F04 | Corrigé |
| F05 Palier avant le figement | Flux cible et huit chemins de préparation listés, avec l'attendu de chacun ; le lien d'occurrence est porté par la séance préparée, ce qui rend impossible un lancement pour une autre occurrence. | Lot 5, § Application ; Tests F05 | Exigences intégrées ; détail au plan du lot 5 |
| F06 Évaluation paresseuse | Dérivation pure et chronologique des passages (date d'effet ≠ date de constat) ; lecture sans écriture ; **consolidation** des passages dérivés aux seuls points d'écriture (lancement, modification de règle, de paliers, du calendrier, détachement), idempotente. | Lot 5, § Passage ; Tests F06 | Exigences intégrées ; détail au plan du lot 5 |
| F07 Modèle des paliers | Exigences D-671 § 2.2–2.6 listées avec le besoin de donnée associé (référence d'époque, paramètre ajouté, changement de référence, modification tracée, incompatibilité, identités stables) et les opérations de matrice. | Lot 5, § Données et matrice | Exigences intégrées ; structure au plan du lot 5 |
| F08 Distance et GPS | Contrôle de compatibilité au lancement du lot 5 : référentiel des paramètres éligibles et types disponibles sur `main` à ce moment ; GPS et mode de mesure non éligibles ; rien d'anticipé. | Lot 5, § Distance ; Risques | Intégré |
| F09 Recouvrements, B16 | Lot 2b : distinction recouvrement informatif / collision effective / historique ; acceptation « Garder les deux » mémorisée par paire d'occurrences ; réévaluée seulement si l'une des deux change. | Lot 2b ; Migration (2b) ; Tests | Intégré ; détail au plan du lot 2b |
| F10 Couverture des tests | Matrice scénario → lot → niveau → attendu → preuve. | § Matrice de couverture | Corrigé |
| F11 Échéance ferme, « Enregistrer » | Indicateur `end_fixed` (valeur initiale : non ferme, D-669 A01 « identifiée explicitement ») ; A-E1, A-E2, A-E3, A-P1 à A-P3 consolidés dans CE-PROG-02-C, D-669, D-671, bornage et réconciliation. | Migration (lot 1) ; Lot 3 ; Documents modifiés | Corrigé ; rendu A-E2 attendu de Hermann |
| F12 Périmètres et barrières | Table des dépendances, préconditions, critères de sortie et barrières par lot ; comportement intermédiaire de chaque PR ; repos ponctuel reporté (AR-1, arbitré). | § Lots, table ; Ambiguïtés | Corrigé |
| F13 PRESERVE / CHANGE / FORBIDDEN | Liste complétée (catalogue, identité des routines, reprise d'exécution, lancement libre, etc.) sans retrait. | § PRESERVE / CHANGE / FORBIDDEN | Corrigé |

## Suivi des constats de la revue documentaire précédente

| Constat | État | Preuve |
|---|---|---|
| B01, B02, I01, I07, M01 | Corrigé (doc) | PR #470 |
| B03, B04 | Corrigé (doc) | Calendrier, D-670 (PR #472) |
| B05, I06 | Corrigé (doc) ; A-P1 à A-P3 validés et consolidés | D-671 (PR #474) ; complément D-671 de cette révision |
| B06 | Corrigé : brouillon et « Terminer la phase » (D-669 A07, D-670), « Enregistrer » (A-E1) ; échéance ferme intégrée (A-E2) — **à approfondir avant le lot 3** : rendu exact | CE-PROG-02-C, D-669 A01 |
| I02, I03 | Corrigé (doc) | D-672 (PR #474, `b5102590`) |
| I04 | Corrigé (règle D-634) ; appliqué à l'écran du programme au lot 3 ; autres écrans **reportés** | Lot 3 |
| I05 | Corrigé par ce plan (besoins de données) | § Migration |
| I08 | Corrigé : une seule confirmation, celle de « Terminer la phase » | D-633, D-670 |

## PLAN

### TÂCHE

PROG-PPR. Une Issue par lot ; les numéros `Txx-Sxx`, la base Git, le mode et l'écrivain sont désignés avant chaque autorisation d'écriture. **L'approbation de ce plan directeur ne vaut pas autorisation d'implémenter un lot.**

### COMPRÉHENSION

**Existant** (code de `main` `a8f26feb`, lecture ciblée) :
- `Program` porte nom, objectif, `startDate`, `endDate`, suivi de la douleur et `terminatedAt`. Une routine est rattachée par `routines.program_id`. L'appartenance d'une occurrence au programme se calcule par date (`programMembership.ts`, RM-275).
- Les occurrences sont calculées par `collectOccurrences` (`src/domain/planning/occurrences.ts` l.223–254) : dates produites par la récurrence (`producedDates`), rang incrémenté pour chaque date produite, exclusions (`routine.exclusions`), exceptions enregistrées rattachées par jour d'origine (`overrides`), occurrences déplacées ou commencées qui ne sont plus produites, créneaux ajoutés (`added`), traces de suppression (`deleted`). Toutes les lectures passent par `RoutineRepository.list` (via `PlanningService`, l.192 et suivantes) ou par `ReminderScheduler.deps.listRoutines`.
- `ProgramService.updateProgram` (l.150–165) écrit le programme seul ; `applyRoutineChanges` (l.202–214) et `removeShortenedSlots` (l.232–237) font des écritures successives, sans transaction ; `discardModalWork` (l.243–248) annule par écritures compensatoires. `Database.withExclusiveTransactionAsync` existe (`Database.ts` l.14) et est utilisé par `SqliteCatalogueRegistry`.
- Le contenu d'une séance est figé par `ExecutionService.prepare(sessionId)` (l.213, `createSessionSnapshot` l.216) ; le lien d'occurrence n'arrive qu'à `start(prepared, occurrence?)` (l.227). Appels : `ExecutionScreen.tsx` l.242 (`prepare`), l.490 (`start`), l.570 (parcours : `prepare` par séance).
- L'écran du programme est une feuille iOS (`ProgramSheetScreen.tsx`). Il n'existe ni phase, ni repos, ni palier.
- Base : version 45 sur `main`. Migrations concurrentes : § T4.

**Cible.** Les règles des documents du référentiel. Ce plan n'en crée aucune ; les choix techniques sont signalés comme tels.

### ARCHITECTURE TRANSVERSE (choix techniques, classe D sauf mention)

#### T1 — Calendrier versionné (F01)

- **Principe.** Le réglage temporel d'un programme (mode et longueur des périodes, repos, durée prescrite, intégré/inséré, phases avec leur identité stable, nombre de périodes et ajustements en jours) est enregistré par **versions datées**. Une version a une date d'effet. Le calendrier d'un jour J (jour actif ou de repos, phase, période) est calculé avec la version en vigueur à J.
- **Date d'effet.** Modification d'un repos : demain (P8). Modification des phases : demain, ou la date propre de l'action pour « Terminer la phase » (M7 : fin de la semaine en cours en calendaire ; ce soir en glissant, P7). Tant que le programme n'a pas commencé, la version unique est remplacée (aucun passé à protéger).
- **Invariant.** Une mutation (M1 à M8) reçoit le passé figé et produit une version dont la projection est identique à la précédente sur tous les jours antérieurs à sa date d'effet. Une mutation qui violerait l'invariant est refusée par le domaine (par exemple supprimer une phase passée, M5). L'invariant est vérifié par un test de propriété sur des suites de mutations.
- **Conséquences.** Repos et jours actifs passés, journée en cours, dates effectives des phases passées et transitions passées restent reproductibles après réouverture, y compris pour les occurrences jamais exécutées (elles sont recalculées avec la version de leur jour). Les volumes historiques (D-672) se calculent jour par jour avec la version du jour.
- **Ancrage.** Les repos restent comptés depuis S (D-633) dans chaque version : seule la version applicable change, pas l'ancrage.
- Structure SQLite proposée au § Migration ; elle pourra être ajustée au plan du lot 1 sans changer ces garanties.

#### T2 — Repos dans le moteur d'occurrences (F02)

- **Un seul calcul.** La règle est appliquée dans `collectOccurrences`, et nulle part ailleurs. Aucun service ne filtre les jours de repos lui-même.
- **Contexte transmis.** `Routine` reçoit un champ de donnée facultatif, `programRestDays` : les intervalles de repos du programme, déjà résolus par version (T1). Il est rempli à un **seul point**, le chargement des routines (`SqliteRoutineRepository.list` et `get`), qui lit les versions du calendrier du programme rattaché. Toutes les lectures (Agenda, Journal, Semaine, Plan, rappels, statistiques, programme) en héritent. Une routine sans programme n'a pas ce champ : sortie strictement identique (test de non-régression sur un jeu de routines existantes).
- **Où s'applique la règle**, pour chaque occurrence résolue :
  - la règle porte sur la **date effective** (déplacée à la main, sinon d'origine), après rattachement des exceptions ;
  - une occurrence **commencée** n'est jamais retirée (D-536) ;
  - une occurrence **non déplacée** dont la date effective est un jour de repos n'est pas rendue : ni prévue, ni manquée, ni rappelée. C'est un filtre, pas une suppression : aucune donnée n'est effacée, et l'occurrence revient si le repos est retiré ;
  - une occurrence **déplacée à la main** est toujours rendue à sa date effective, qu'elle tombe sur un jour actif ou sur un jour de repos, y compris quand le repos est créé après le déplacement ; elle est alors prévue, rappelée et comptée comme une autre (AR-2, arbitré : D-630 complété) ;
  - le **rang de rotation** n'est pas modifié : il est compté sur toutes les dates produites, comme pour un retrait (convention déjà en vigueur dans `occurrences.ts` l.32–35, « un retrait ne décale pas le motif des suivantes ») ;
  - les **traces** de suppression (`deleted`) d'un jour de repos ne sont pas rendues ;
  - un **créneau ajouté à la main** (Plan, D-554) suit la même règle : rendu, rappelé et compté sur un jour de repos, y compris si le repos est créé après l'ajout (AR-3, arbitré) ;
- **Journée en cours.** Garantie par T1 (aucune version n'a d'effet aujourd'hui).
- **Rappels.** Calculés depuis les mêmes occurrences : aucun rappel un jour de repos.

#### T3 — Édition transactionnelle du programme (F04)

- **Étapes**, dans cet ordre :
  1. **Brouillon** en mémoire : programme, version de calendrier proposée, rattachements et détachements, bornes de routines.
  2. **Projection** (fonction pure) : nouvelles dates, version, occurrences futures ajoutées ou retirées par routine, bornes liées suivies, conflits d'échéance ferme, incohérences de dates propres.
  3. **Confirmations** à l'écran, à partir de la projection (O1, B21, D-670, M7, A07) ; aucune écriture.
  4. **Validation** : revalidation du brouillon contre l'état stocké relu (un changement concurrent, par exemple une occurrence commencée entre-temps, relance la projection).
  5. **Persistance atomique** : une seule transaction `withExclusiveTransactionAsync` pour toutes les écritures (programme, version, rattachements, bornes, exclusions d'occurrences futures, consolidation des paliers au lot 5). Les dépôts concernés reçoivent une variante qui écrit dans la transaction fournie.
  6. **Rappels** : `ReminderScheduler.refresh()` **après** la validation, hors transaction. Il reconstruit tout et est idempotent ; un échec est sans effet sur les données et se rattrape au prochain rafraîchissement (démarrage, retour au premier plan, écriture suivante). Les rappels ne sont jamais présentés comme faisant partie de la transaction.
- **Échec** pendant la transaction : annulation complète (`ROLLBACK`), brouillon conservé à l'écran, message d'échec existant ; aucune mutation partielle.
- **Annuler** (croix) : le brouillon est abandonné ; aucune écriture de programme, de bornes, d'occurrences ni de rappels. Exception conservée : les routines créées par « + Planifier une séance » depuis l'écran sont enregistrées à leur création et supprimées à l'annulation par `discardModalWork` ; ce mécanisme compensatoire est **préservé à l'identique**, et n'est pas présenté comme transactionnel.
- **« Terminer la phase »** (A07) : avec un brouillon modifié, Enregistrer ou Annuler d'abord ; puis l'action passe par les mêmes étapes 2 à 6.
- **Interfaces lot 1 → lot 2.** Le lot 1 livre la projection calendrier (version, jours de repos, occurrences retirées par le repos) et le point d'extension « conséquences des bornes » de la projection, sans règle de bornage. Le lot 2 branche le bornage (D-635) sur ce point d'extension.

#### T4 — Coordination des migrations (F03)

- **Inventaire** du 10/12/2026 (`git fetch`, lecture de `constants.ts` et de `migrations/` sur chaque branche distante) :

| Version | Contenu | Branches (fichier identique) |
|---|---|---|
| 46 | Format objet (D-618 à D-626) | `feat/formats-presentation-champs`, `feat/distance-lot-1-socle-exercice-libre`, `recette/agenda-axe-20261124`, `diag/*`, `docs/analyse-soubresaut-composition-20261210`, `spike/e4-reanimated-deplacement`, `claude/admiring-babbage-5v0tzs`, `claude/media-cloud-comparaison` |
| 47 | Format d'un modèle dans un circuit | mêmes branches, sauf les deux `claude/*` |
| 48 | Récupération entre les blocs | idem |
| 49 | Distance (D-656, RM-284) | idem |

  Une seule chaîne concurrente, 46 → 49, partagée. Aucune autre migration au-delà de 45 n'a été trouvée.
- **Protocole avant chaque migration** (au codage d'un lot) :
  1. relever la version de `main` et refaire l'inventaire ci-dessus ;
  2. fixer l'ordre d'intégration avec Hermann si une chaîne concurrente n'est pas encore sur `main` ;
  3. numéroter la migration du lot à la suite de la dernière version qui sera intégrée **avant** elle (aujourd'hui : 50 si la chaîne 46–49 est intégrée d'abord) ; ne pas prendre un numéro qui laisse un trou dans la chaîne applicable ;
  4. consigner le numéro et l'inventaire dans le rapport du lot.
- **Avant la fusion** : refaire l'inventaire ; si l'ordre a changé, renuméroter **uniquement** la migration non fusionnée du lot ; rejouer la chaîne complète depuis 45 avec des données existantes. Une migration déjà fusionnée n'est jamais réécrite.

### LOTS

Chaque lot est livré par sa propre PR vers `main`, avec rapport de mission, contrôle de synchronisation code / doc et liste des vérifications iPhone.

| Lot | Périmètre | Dépend de | Préconditions | Comportement à l'intégration | Critères de sortie | Barrières |
|---|---|---|---|---|---|---|
| 1 | Modèle, calendrier versionné, phases (domaine), repos dans les occurrences, échéance ferme (domaine), transaction d'édition | — | `PLAN_APPROVED` du lot ; T4 fait | Aucun programme n'a de repos ni de phase (aucune interface pour les créer) : comportement visible identique ; seules les données et le moteur changent | Tests T1, T2, T3, migrations, non-régression des routines sans programme | Revue d'implémentation ChatGPT |
| 2 | Bornage strict D-635 sur l'écran actuel (dialogue « Ajuster les dates » / « Annuler », bornes liées, dates bornées) | 1 | Lot 1 fusionné | La feuille actuelle utilise le nouveau dialogue ; D-564/D-566 remplacés | B01–B13, B17–B21, B24 ; A-E3 | Revue ChatGPT ; contrôle iPhone des dialogues |
| 2b | Recouvrements et collisions | 2 | Lot 2 fusionné ; peut avancer en parallèle de 3 ou 4 sur une branche distincte, migration coordonnée (T4) | Signalements ajoutés aux flux existants | B14–B16, B22, B23 | Revue ChatGPT ; contrôle iPhone |
| 3 | Écran du programme en plein écran : phrase de réglage, repos, phases, D-670, A07, échéance ferme (écran), « Enregistrer » (A-E1), marges D-634 | 1, 2 | Lots 1 et 2 fusionnés ; rendu A-E2 livré par Hermann pour la seule partie échéance ferme | La feuille est remplacée ; repos et phases deviennent saisissables | C01–C13, C21, C22, A-E1, A-E2 | Revue ChatGPT ; **validation visuelle Hermann** |
| 4 | Plan du programme : trois vues, comptage et navigation (D-672) | 1, 3 | Lot 3 fusionné | Le plan s'ajoute à l'écran du programme | C20, D-672 | Revue ChatGPT ; **validation visuelle Hermann** |
| 5 | Paliers, premier lot : paramètres d'exécution | 1, 2, 3 ; 2b pour la cohabitation | Lots 1–3 fusionnés ; plan détaillé du lot 5 approuvé ; contrôle Distance (F08) | Paliers créables ; appliqués au lancement | C14–C17, C19, A-P1–A-P3, F05, F06 | Plan propre revu ; revue ChatGPT ; **validation visuelle Hermann** |
| 6 | Planification par palier (D-669 P1) | 5 | Lot 5 fusionné ; plan détaillé du lot 6 approuvé | — | C18 | Plan propre revu |

Interactions : le lot 5 ne change ni les dates, ni la fréquence, ni la composition des occurrences ; il ne crée donc ni ne lève de collision (lot 2b). Les éléments « Planification » de PROG 14/14b relèvent du lot 6 et ne sont pas réalisés au lot 5.

#### Lot 1 — Modèle, calendrier, repos dans les occurrences

- **Domaine** :
  - `Program.ts` : réglage des périodes, repos, durée prescrite, phases, `endFixed`.
  - `ProgramStructure.ts` (nouveau) : types, validation (1 ≤ durée de repos < cadence ; compatibilité D-632), versions (T1).
  - `programCalendar.ts` (nouveau, pur) : placement des repos (calendrier § 2) ; fin calculée en inséré ; dates effectives des phases et fractions (P3, P4) ; transitions réelles (une reprise après un repos n'en est pas une) ; jours actifs ; calcul par version (T1) ; conséquence affichée dans la phrase de réglage.
  - `phaseMutations.ts` (nouveau, pur) : M1 à M8 (P5, A05, P6, A10, D-670, M7 selon P7, M8) et échéance ferme (option qui déplacerait la fin indisponible, raison fournie ; D-669 A01, D-670). Chaque mutation retourne la nouvelle version et ses conséquences, ou un refus motivé.
  - `programEditProjection.ts` (nouveau, pur) : projection T3, avec le point d'extension des bornes.
- **Occurrences** : T2.
- **Services** : `ProgramService` passe par T3 ; `setRoutineProgram` et toute écriture qui change des occurrences rafraîchissent les rappels après validation (ce n'est pas le cas aujourd'hui).
- **Persistance** : migration du lot 1 (T4) ; `SqliteProgramRepository`, `ProgramRepository`, `SqliteRoutineRepository` (champ `programRestDays`).

#### Lot 2 — Bornage strict des routines (D-635, D-669 A11)

- `ProgramService.ts`, `PlanningService.ts`, `programMembership.ts`, `programWindow.ts`.
- Bornes liées ou propres : un indicateur par borne. Une borne liée suit le programme ; une date propre ne bouge pas et l'incohérence est signalée.
- `OutsidePeriodDialog.tsx` devient « Ajuster les dates » / « Annuler » (O6), avec le nombre d'occurrences retirées (O1, B05). « Aucune séance dans le programme » : « Modifier les dates » / « Annuler » (B21).
- Dates bornées dans l'éditeur de planification, y compris depuis le Journal (O2, B13).
- Programme raccourci (B10, B11) : confirmation avec le nombre d'occurrences retirées, ou annulation (O1), dans la projection T3.
- Routines qui débordent déjà (A-E3) : non modifiées par la migration ; dialogue à la prochaine modification de la routine ou du programme. Aucune seconde routine (D-635).
- Détachement (B24) : bornes liées → propres ; un passage « À la transition de phase » devient Manuel au lot 5.

#### Lot 2b — Recouvrements (B14 à B16, B22, B23, O3)

- **Trois cas distincts** : recouvrement de périodes sans collision (information) ; collision effective (même séance de référence, même jour, O3) entre occurrences futures ; occurrences passées ou exécutées (historique, jamais présentées comme à résoudre).
- **Contrôle** à la création et à toute modification des dates, de la fréquence ou de la composition (B22, B23), dans la projection T3 ou celle de la planification.
- **« Garder les deux »** (B16) : acceptation mémorisée pour la paire d'occurrences (routine et clé de chacune, séance, date). Elle reste valable tant que les deux occurrences existent avec la même date et la même séance ; elle n'est pas présentée de nouveau ; elle tombe si l'une change, et la collision est alors réévaluée.
- Jamais de suppression ni de fusion automatique.
- Détail technique au plan propre du lot 2b.

#### Lot 3 — Écran du programme en plein écran (D-633, D-634, D-670, CE-PROG-02-C)

- Écran plein écran au gabarit de la composition : en-tête fixe (croix et titre), « Enregistrer » en bas, bouton « + » flottant. La route `app/program-sheet.tsx` passe en plein écran.
- Zone de contexte : nom, Début, Durée, Fin. Début et Fin ouvrent le calendrier natif ; Durée ouvre une roue native `@expo/ui` à deux colonnes (faisabilité à vérifier dans la documentation Expo v57 au plan du lot ; une difficulté n'autorise pas de remplacement, REWORK06). Durée et Fin se recalculent l'une l'autre.
- **Échéance ferme** (A-E2) : interrupteur dans les modales de sélection de la date de fin et de la durée ; astérisque ou symbole à côté de la fin ferme ; options qui la déplaceraient indisponibles avec leur raison. **Rendu exact attendu de Hermann** ; seule cette partie en dépend.
- **« Enregistrer »** (A-E1) : actif dès qu'une modification valide existe ; grisé si le brouillon est invalide ou identique ; en création, actif dès qu'il y a un nom.
- Phrase de réglage : un composant « Valeur modifiable » par valeur, avec la conséquence entre parenthèses ; « inséré » grisé s'il est incompatible.
- Phases : « Sans phase » ; ajout (désactivé avec invitation si trop court) ; suppression ; changement de durée (dialogue natif à deux choix, D-670) ; « Terminer la phase » (confirmation et choix dans la même fenêtre ; brouillon : A07).
- Bouton « + » : ajouter une phase, rattacher une routine (lot 2), planifier une séance (flux existant `/planning?programId`).
- Cartes de phase et de routine ; section Paliers « Aucun » jusqu'au lot 5.
- Marges D-634 sur cet écran (C21) ; autres écrans reportés.
- Fichiers : `src/features/programs/` (écran et composants), `programPresentation.ts`, `programPeriod.ts`, i18n.

#### Lot 4 — Plan du programme (D-633, D-672)

- Moteur pur `programPlanModel.ts` : périodes, colonnes et repos (par version, T1) ; barres de routine ; une marque par séance (états de l'Agenda D-599 ; séance supprimée en gris, hors des deux compteurs) ; « réalisées » (séances complétées) et « prévues » ; durées prévue (qualifiée « ≈ », « ≥ ») et réalisée ; couleurs de la frise à la semaine.
- Trois vues : frise au jour (6 semaines), frise à la semaine (13 semaines), calendrier (un mois) ; composant sur mesure (chapitre 12).
- Navigation : flèches ou glissement horizontal, d'une semaine pour les deux frises et d'un mois pour le calendrier ; arrêt aux bornes, flèche grisée ; vue mémorisée par programme, hors brouillon ; sélection conservée au changement de vue, effacée si l'élément est supprimé ; pas de pincement.
- La sélection d'une phase ou d'une routine affiche sa carte (lot 3).

#### Lot 5 — Paliers, premier lot : paramètres d'exécution (D-629, D-633, D-668, D-669, D-671, CE-PROG-04)

Exigences du plan directeur ; un plan détaillé propre, soumis à revue, précède le code.

- **Données et matrice** (F07, D-671 § 2.2–2.6). Besoins, chacun avec sa donnée :

| Exigence | Besoin de donnée |
|---|---|
| Identité stable des paliers et des éléments suivis (§ 2.2) | Identifiant de palier ; paramètre suivi désigné par l'identifiant stable de l'élément de la séance et la clé du paramètre |
| Valeurs explicites par palier (§ 2.1, 2.6) | Valeur par palier et paramètre suivi ; « — » (absence) distincte d'une valeur |
| Référence d'époque des paliers passés (§ 2.4) | Valeurs de référence des paramètres suivis relevées à l'activation de chaque palier |
| Paramètre ajouté en cours (§ 2.4) | Date d'ajout ; paliers passés sans valeur (« — ») ; actif et futurs initialisés à la référence, à confirmer |
| Changement de référence signalé, ancienne et nouvelle (§ 2.6) | Dernière valeur de référence prise en compte, par paramètre suivi |
| Modification du palier actif tracée (§ 2.4) | Événement avec anciennes et nouvelles valeurs |
| Alignement explicite (§ 2.6) | Événement avec les valeurs alignées |
| Incompatibilité, exécution sans le paramètre (§ 2.5, 2.6, A-P3) | Événement lié à l'exécution, avec le paramètre écarté et la confirmation |

  Opérations de matrice : le premier palier copie la référence ; un nouveau palier copie le précédent ; ajout en fin, insertion, suppression ; pas de réorganisation libre ; palier actif et passés non supprimables ; valeurs passées en lecture seule ; référence non modifiable depuis la matrice ; aucune modification structurelle de la séance par palier.
- **Passage** (F06, D-668, D-669 A04 A09 A10, A-P1, A-P2) :
  - dérivation **pure et chronologique** des passages depuis le dernier passage enregistré jusqu'à aujourd'hui, à partir : de la nature et de ses changements datés (A-P2), du calendrier versionné (T1), des créneaux complétés (A-P1, A09), des passages manuels ;
  - chaque passage porte sa **date d'effet** (le jour où il a eu lieu) et, une fois enregistré, sa **date de constat** ; exemple : P1 le 01/10, transitions réelles les 08/10 et 15/10, réouverture le 18/10 → P2 en effet le 08/10, P3 en effet le 15/10, constatés le 18/10 ;
  - durée : le temps s'écoule pendant un repos intégré, il est suspendu pendant un repos inséré ; un passage qui échoit pendant un repos prend effet au premier jour actif (A04) ; reprise de la même phase après repos : pas de passage (D-668) ; dernier palier conservé ;
  - **lecture sans écriture** : Agenda, Journal, écran du programme et `prepare` calculent le palier applicable sans rien enregistrer ni créer d'exécution ;
  - **consolidation** : les passages dérivés sont enregistrés aux seuls points d'écriture qui pourraient changer la dérivation — lancement d'une séance (`start`), modification de la nature, des paliers ou du calendrier, détachement, suppression des phases — dans la même transaction que cette écriture (T3). Idempotente : un passage est identifié par la routine et son rang de palier ; une consolidation concurrente ou répétée produit le même résultat, sans doublon ;
  - aucune tâche de fond.
- **Application** (F05, D-671 § 2.3, D-536). Flux : séance de référence + lien d'occurrence → palier applicable à la date effective de l'occurrence → remplacement des seuls paramètres suivis → contrôle des incompatibilités → `createSessionSnapshot` → compilation → exécution existante. Le lien (routine, clé d'origine, rang de séance) est transmis à `prepare` et porté par la séance préparée ; `start` utilise ce lien, ce qui exclut un lancement pour une autre occurrence. La date effective et la séance sont résolues par le moteur d'occurrences, pas déduites de la clé. Le moteur générique d'exécution n'est pas modifié. Chemins et attendus :

| Chemin | Attendu |
|---|---|
| Séance libre depuis le catalogue (sans lien) | Référence seule, inchangé |
| Séance depuis l'Agenda | Palier applicable à la date effective |
| Rattrapage d'une occurrence passée | Palier applicable à la date effective de l'occurrence rattrapée |
| Parcours à plusieurs séances, préparation de l'aperçu (`ExecutionScreen` l.570) | Chaque séance préparée avec le même lien et son rang |
| Écran « Avant la séance » | Aperçu identique à ce qui sera lancé |
| Reprise d'une exécution interrompue | Instantané enregistré relu, jamais reconstitué |
| Occurrence déjà commencée | Prescription de l'instantané conservée |
| Lien de `prepare` ≠ occurrence lancée | Impossible par construction ; test dédié |

- **Distance et GPS** (F08). Au lancement du lot 5 : relever sur `main` le référentiel des paramètres éligibles et les types disponibles. Éligibles : objectif en durée, en répétitions, en distance **si Distance est sur `main`** ; unité et mode d'exécution selon les contraintes existantes. Non éligibles : GPS, mode de mesure GPS/déclaratif, structure de la séance ; répétition et grille des séances au lot 6. Tests sur les types effectivement disponibles. Tout écart avec ce périmètre repasse en revue (V1.3).
- **Écrans** : matrice PROG 14 et paramètres suivis PROG 14b, sans la section Planification ; ligne « Paliers » de la planification ; section Paliers de la carte de routine ; palier dans le Journal (avec le passage manuel) et dans l'Agenda (sans action) ; flèches ▲ ▼ et « modifié ».

#### Lot 6 — Planification par palier (D-669 P1)

Répétition et grille des séances par palier : ancrage, exception incompatible, rang de rotation (réconciliation, § 2.9). Plan détaillé propre, soumis à revue après le lot 5.

**Hors périmètre (reports tracés) :**
- démarrage différé d'une routine (D-669 P3) ;
- retour à un palier antérieur (D-669 A08) ;
- continuer une routine hors du programme (D-671) ;
- étape 3 de la PR #464 (D-671) ;
- application de D-634 aux autres écrans ;
- repos ponctuel (AR-1, arbitré : reporté ; son point d'entrée reste à concevoir ; T1 et T2 l'accueilleront sans changement de modèle).

### MIGRATION / DONNÉES

Besoins et proposition de schéma, numérotation selon T4, à confirmer au plan de chaque lot.

| Lot | Table | Contenu | Données existantes |
|---|---|---|---|
| 1 | `programs` + | `end_fixed` (échéance ferme) | 0 : non ferme (D-669 A01 : une fin ferme est « identifiée explicitement ») |
| 1 | `programs` (conservé) | `end_date` reste stockée et recalculée (requêtes RM-275 inchangées) | inchangée |
| 1 | `program_calendar_versions` (nouvelle) | `id`, `program_id` (cascade), `effective_from`, réglage complet : mode (`SLIDING`/`CALENDAR`), longueur de période, durée prescrite, repos (durée, cadence, unité d'origine, intégré/inséré), phases (identifiant stable, position, nom, nombre de périodes, ajustement en jours) ; date de création | une version par programme, `effective_from` = début, `SLIDING`, 7 jours, durée = `end − start + 1`, sans repos ni phase |
| 2 | `routines` + | `start_linked`, `end_linked` | 1 si la borne égale celle du programme, sinon 0 |
| 2b | `routine_collision_acceptances` (nouvelle) | séance, date, routine et clé de chacune des deux occurrences, date d'acceptation | aucune ligne |
| 4 | `programs` + | `plan_view` (null, `DAY`, `WEEK`, `MONTH`) | null |
| 5 | à fixer au plan du lot 5 | besoins du tableau F07 ; règle de passage datée ; passages avec date d'effet et de constat, clé d'unicité (routine, rang) | aucune ligne |

**Contraintes :**
- L'objectif reste stocké ; il n'est plus affiché ni saisi.
- Aucune migration ne modifie des occurrences passées ou commencées, ni des exécutions, ni une migration déjà fusionnée.
- Routines qui débordent déjà : non modifiées (A-E3).
- Chaque migration est testée depuis la version précédente avec des données existantes, et la chaîne complète depuis 45 est rejouée avant fusion (T4).

### MATRICE DE COUVERTURE (F10)

Niveaux : **D** domaine pur (Jest) ; **B** base de données (Jest, `NodeSqliteDatabase.openInMemory`) ; **S** services (Jest) ; **É** écran (Jest, React Native Testing Library) ; **i** iPhone (Hermann). Preuve : fichier de test nommé dans le rapport du lot, ou recette iPhone tracée.

| Scénario / règle | Lot | Niveau | Attendu |
|---|---|---|---|
| E1 à E4 | 1 | D | Dates exactes des repos, fin et jours actifs du calendrier § 2 |
| D-631 A et B | 1 | D | 8 + 2 et 10 + 2 semaines |
| D-632 (28 j, 31 j, refus, 35 j) | 1 | D | Compatibilités et refus |
| M1, M2 (C02, C03) | 1 | D | Moitiés P5 ; désactivations A05 ; aucune durée nulle |
| M3, M4, M5 (C03) | 1 | D | P6 ; retour « Sans phase » (A10) ; phase passée ou en cours non supprimable |
| M6 (D-670) | 1 ; 3 | D ; É | Deux choix ; dernière phase sans question ; option grisée si la suivante ne peut céder |
| M7 (C10) | 1 ; 3 | D ; É | Calendaire : fin de semaine ; glissant : ce soir (P7) ; prescriptions commencées intactes |
| M8 (C05, C22) | 1 ; 3 | D ; É | Changement de mode refusé dès une occurrence passée **ou** commencée, même sans exécution |
| P1 | 1 ; 3 | D ; É | Inséré : Durée = entraînement, Fin calculée, conséquence affichée |
| P2 | 1 | D | Repos tronqué à la fin en intégré |
| P3, P4 (C04) | 1 | D | Fractions calculées, non saisissables ; première semaine partielle |
| P5, P6, P7 | 1 | D | Voir M1–M7 |
| P8 (C09) | 1 | D ; B | Effet à partir de demain ; journée en cours intacte |
| P9 | 1 ; 3 | D ; É | Conversion jours ↔ semaines seulement pour un multiple de 7, sans arrondi |
| C01 | 3 | É ; i | Programme sans phase ni repos ; annulation sans écriture |
| C06, C07, C08 | 1 | D | Premier repos, périodicité, A03, repos à une transition |
| C11, A-E2 | 1 ; 3 | D ; É ; i | Échéance ferme : option indisponible et raison ; aucune prolongation silencieuse ; rendu validé séparément |
| C12, A07 | 3 | É | Brouillon : Enregistrer ou Annuler avant « Terminer la phase » |
| C13, B01–B13, B17–B21, B24 | 2 | S ; É ; i | D-635 ; B10, B11, B13 testés comme règles validées (A11) |
| B06, B07 | 2 | S | Non-régression : aucune seconde routine créée |
| B14–B16, B22, B23 | 2b | S ; i | Information, collision, « Garder les deux » mémorisé, réévaluation après changement |
| B20 | 2 ; 5 | S | Bornes avec paliers : paliers non atteints conservés, pas de recalcul rétroactif |
| B24 | 2 ; 5 | S | Détachement : bornes propres (lot 2) ; transition → Manuel (lot 5) |
| C14 | 5 | D | Une transition réelle = un palier ; pas de passage à la sortie d'un repos ; dernier conservé ; valeurs identiques |
| C15 | 5 | D | A04 : échéance pendant repos, date d'effet au premier jour actif |
| C16, A-P1 | 5 | D ; S | Parcours : créneau complété seulement si toutes ses séances le sont ; partiel, arrêté, supprimé non comptés |
| C17 | 5 | D ; S ; É | Référence modifiée : changement signalé, alignement explicite, incompatibilité, historique et référence d'époque |
| C18 | 6 | — | Plan du lot 6 |
| C19, A10 | 5 | D ; S | Détachement et suppression des phases : Manuel ; retour arrière reporté |
| C20, D-672 | 4 | D ; É ; i | Une marque par séance ; supprimée en gris hors compteurs ; partielle, arrêtée, non terminée ; semaine entièrement en repos ; semaine en cours et à venir ; durées qualifiées et réelles ; vue mémorisée prioritaire ; période initiale ; plages 6/13 semaines ; pas d'une semaine (frises) et d'un mois (calendrier) ; bornes ; sélection conservée puis effacée après suppression |
| C21 | 3 | i | Premier et dernier éléments visibles et touchables hors des zones d'action |
| A-E1 | 3 | É | « Enregistrer » selon brouillon valide, invalide, identique, création |
| A-E3 | 2 | B ; S | Migration sans correction ; dialogue à la modification suivante |
| A-P2 | 5 | D | Changement de nature : palier actif conservé, compteur depuis son activation, transitions postérieures seules |
| A-P3 | 5 | S ; É | Élément supprimé : signalement, confirmation, trace |
| F01 | 1 | D ; B | Repos 2 j / 10 j semaines 1–5 puis 3 j / 14 j : semaines 1–5 restituées à l'identique après réouverture, occurrences non exécutées comprises ; ajout, modification, suppression d'un repos ; modification de phase ; invariant de préfixe sur suites de mutations |
| F02 | 1 | D ; S | Récurrence normale ; occurrence déplacée à la main vers un repos (rendue, rappelée, comptée) et hors d'un repos ; repos créé après un déplacement (occurrence conservée) ; créneau ajouté à la main sur un repos, et repos créé après l'ajout (rendu) ; commencée ; traces ; rotation x/n inchangée ; rappels ; Agenda, Journal, Semaine, Plan et statistiques cohérents ; routines sans programme identiques |
| F03 | 1 à 5 | B | Chaîne rejouée depuis 45 ; numéro consigné ; aucune migration fusionnée réécrite |
| F04 | 1 ; 2 ; 3 | S | Annulation sans écriture ; échec simulé en milieu de transaction sans mutation partielle ; raccourcissement confirmé ; succès cohérent (programme, bornes, occurrences, rappels) ; D-536 |
| F05 | 5 | S ; i | Les huit chemins du lot 5 ; palier appliqué depuis l'Agenda sur iPhone |
| F06 | 5 | D ; S | Transitions non observées ; échéance pendant repos ; reprise sans transition ; lectures répétées sans écriture ; consolidations concurrentes sans doublon ; dernier palier ; changement de règle ; redémarrage |
| REWORK06 | 3 ; 4 | É ; i | Calendrier natif, roue `@expo/ui`, dialogues natifs, sans repli personnalisé |
| Non-régression | 1 à 5 | D ; S | Routines sans programme, rotation, exceptions, rattrapage, rappels identiques |

**Sur iPhone** (Jest ne les remplace pas) : rendu plein écran ; roue et calendrier natifs ; marges D-634 ; glissement des frises et du calendrier ; programme long et dense ; rappels réellement replanifiés après un repos ; palier appliqué à une séance lancée depuis l'Agenda.

### RISQUES / EFFETS DE BORD

- **Moteur d'occurrences** partagé (Agenda, Journal, Semaine, Plan, rappels, statistiques) : règle unique (T2) et non-régression obligatoire.
- **Coût du calendrier versionné** : calcul par version à chaque lecture ; mettre en cache les intervalles de repos par programme au chargement.
- **Migrations** : chaîne concurrente 46–49 ; protocole T4.
- **Transaction** : les dépôts actuels écrivent hors transaction ; leur variante transactionnelle doit couvrir toutes les écritures du lot, sinon le lot n'est pas conforme à T3.
- **Paramètres d'exécution** : chevauchement avec Distance ; contrôle F08.
- **Évaluation paresseuse** : les rappels ne portent pas le palier (ils ne montrent pas les paramètres) ; à vérifier sur iPhone.
- **Plan sur mesure** : performance d'un long programme en frise au jour ; virtualisation par plage.
- **Remplacement de la feuille** : préserver la confirmation de raccourcissement, l'annulation (`discardModalWork`), le consentement douleur et la suppression du programme.

### PRESERVE / CHANGE / FORBIDDEN

| Élément | Statut |
|---|---|
| Catalogue des programmes (CE-PROG-01, 03), duplication, suppression | PRESERVE |
| Suivi de la douleur et consentement (D-577) | PRESERVE |
| Identité des routines et des occurrences historiques (clés d'origine) | PRESERVE |
| Occurrences, rappels et planification des routines sans programme ; rotation x/n ; exceptions ; rattrapage sur 10 jours | PRESERVE |
| Séance de référence et paramètres non suivis | PRESERVE |
| Lancement libre hors routine | PRESERVE |
| Reprise d'une exécution depuis son instantané | PRESERVE |
| `executions.program_id` (D-574) ; protection du passé (D-536) ; instantané figé au lancement | PRESERVE |
| Annulation compensatoire `discardModalWork` des routines créées depuis l'écran | PRESERVE |
| Écran de planification d'une routine | PRESERVE, sauf bornes de dates (lot 2) et ligne « Paliers » (lot 5) |
| Écran du programme (feuille, Dates / Durée, ligne d'information) | CHANGE (lot 3) |
| Dialogue hors période Garder / Supprimer / Annuler | CHANGE (lot 2) |
| Écritures du programme : transaction unique | CHANGE (lot 1, T3) |
| Calendrier du programme versionné | CHANGE (lot 1, T1) |
| Vue du plan mémorisée hors brouillon | CHANGE (lot 4) |
| Résolution de la prescription avant l'instantané | CHANGE (lot 5) |
| Objectif du programme | CHANGE : stocké, plus affiché ni saisi |
| Remplacer une primitive native (calendrier, roue, dialogue) par un composant maison sans arbitrage | FORBIDDEN |
| Modifier une occurrence passée ou commencée, une exécution, ou le passé du calendrier | FORBIDDEN |
| Segmentation automatique ou création d'une seconde routine | FORBIDDEN |
| Phases parallèles ou chevauchantes | FORBIDDEN |
| Retour de la modale D-631 | FORBIDDEN |
| Choix d'un jour de référence des semaines calendaires | FORBIDDEN |
| Pincement pour changer de vue | FORBIDDEN |
| Fin manuelle comme paramètre de phase (l'action « Terminer la phase » reste) | FORBIDDEN |
| Confirmation des passages automatiques de palier | FORBIDDEN |
| Borne de routine liée à une phase | FORBIDDEN |
| Modification structurelle de la séance par palier | FORBIDDEN |
| Anticiper le lot 6 ou un report (P3, A08, continuer hors programme, repos ponctuel) | FORBIDDEN |
| Tâche de fond pour les paliers ; création d'exécution à la lecture | FORBIDDEN |

Le plan détaillé de chaque lot reprend ses lignes ; son rapport démontre la conservation de chaque PRESERVE.

### AMBIGUÏTÉS

**Arbitrées** par Hermann le 10/12/2026 (« AE2- à intégrer des à présent. […] Pour le reste, c'est validé » ; « D635 est juste » ; « Non par un interrupteur visible à l'écran, ou plutôt dans les modales de sélection de date de fin et de durée, et une astérisque ou un symbole pour le mentionner. Je regarde ça dans une autre session. ») et consolidées dans les documents normatifs :

| ID | Décision | Consolidée dans |
|---|---|---|
| A-E1 | « Enregistrer » actif dès qu'une modification valide existe ; grisé si invalide ou identique ; en création, dès qu'il y a un nom | CE-PROG-02-C |
| A-E2 | Échéance ferme : interrupteur dans les modales de date de fin et de durée ; astérisque ou symbole ; option qui la déplace indisponible et expliquée. Rendu exact attendu de Hermann (lot 3 seulement) | D-669 A01, CE-PROG-02-C |
| A-E3 | D-635 inchangé ; routines débordantes non modifiées par la migration ; dialogue à la modification suivante | Bornage § 1 |
| A-P1 | Créneau à plusieurs séances complété quand toutes le sont | D-671, réconciliation § 2.7 bis |
| A-P2 | Changement de nature permis ; palier actif conservé ; compteur depuis son activation ; transitions postérieures seules | D-671, réconciliation § 2.7 bis |
| A-P3 | Élément supprimé : incompatibilité signalée ; exécution sans le paramètre confirmée et tracée | D-671, réconciliation § 2.7 bis |

**Arbitrées ensuite** (Hermann, 10/12/2026 : « 1. Ok. » ; Hermann, 10/12/2026 : « 2. Ko. Je propose qu'une séance déplacée à la main puisse être posée sur un repos. ») :

| ID | Décision | Consolidée dans |
|---|---|---|
| AR-1 | Repos ponctuel reporté à une évolution ultérieure ; point d'entrée à concevoir | Registre, D-630 |
| AR-2 | Une séance déplacée à la main peut être posée sur un jour de repos ; elle y reste rendue, rappelée et comptée, y compris quand le repos est créé après le déplacement. Une séance non déplacée n'apparaît pas pendant un repos | Registre, D-630 ; calendrier § 1 |
| AR-3 | Un créneau ajouté à la main (Plan, D-554) suit la même règle qu'une séance déplacée à la main : rendu, rappelé et compté sur un jour de repos, y compris si le repos est créé après l'ajout. Hermann, 10/12/2026, à la question « Un créneau ajouté à la main dans le Plan sur un jour de repos […] suit-il la même règle qu'une séance déplacée à la main ? » : « Oui. » | Registre, D-630 ; calendrier § 1 |

**Encore nécessaires** : aucune.

### STATUT

`PLAN_READY_FOR_REVIEW`

---

## Texte proposé pour les Issues (non créées)

> **PROG-PPR — Programmes : phases, repos, bornage, écran, plan, paliers**
>
> **Sources** : D-628 à D-635 et D-668 à D-672 ; calendrier ; bornage ; réconciliation des paliers ; CE-PROG-02-C ; CE-PROG-04 ; Figma PROG 13, 14, 14b, 16 à 21.
>
> **Lots** : 1 modèle et calendrier ; 2 bornage (2b recouvrements) ; 3 écran plein écran ; 4 plan ; 5 paliers (paramètres d'exécution) ; 6 planification par palier.
>
> **Critères** : matrice de couverture du plan ; aucune régression des routines sans programme ; rendu des lots 3 à 5 validé sur iPhone par Hermann ; une autorisation `PLAN_APPROVED` par lot.

## Constats, preuves, hypothèses

- **Preuves** :
  - code lu sur `a8f26feb` : `occurrences.ts` (l.32–35, 156–255), `ProgramService.ts` (l.131–248), `Database.ts` l.14, `ExpoDatabase.ts` l.39–58, `SqliteCatalogueRegistry.ts` (transactions), `PlanningService.ts` (chargement des routines), `ReminderScheduler.ts` (l.48, 96), `ExecutionService.ts` l.213–227, `ExecutionScreen.tsx` l.242, 490, 570 ;
  - inventaire des migrations : `git fetch` puis lecture de `constants.ts` et `migrations/` sur toutes les branches distantes ; empreintes Git identiques des fichiers 046 à 049 ;
  - rapport de revue `bb47054f` lu en entier.
- **Hypothèses non démontrées** :
  - performance du calcul par version et du plan sur un programme long ;
  - roue `@expo/ui` à deux colonnes en plein écran (documentation Expo v57, au lot 3) ;
  - la reprise d'une exécution interrompue ne passe pas par `prepare` : à confirmer au plan du lot 5.
- **Modifications réalisées** (cette révision) :
  - ce rapport, réécrit (la ligne de titre abîmée par le commit `f25fbec6` est corrigée) ;
  - registre, D-669 A01 : marquage de l'échéance ferme et valeur des programmes existants ;
  - registre, D-671 : A-P1 à A-P3 ;
  - chapitre 13, CE-PROG-02-C : « Enregistrer » et échéance ferme (texte « à compléter » barré et annoté) ;
  - bornage § 1 : A-E3 ;
  - réconciliation § 2.7 bis : A-P1 à A-P3 ;
  - registre, D-630, et calendrier § 1 : AR-1 (repos ponctuel reporté), AR-2 (séance déplacée à la main sur un repos) et AR-3 (créneau ajouté à la main).
- **Synchronisation code / doc** : classe B (arbitrages explicites de Hermann) ; aucun code.
- **Non corrigé / hors périmètre** : rendu A-E2 en conception ; Figma non modifié ; PR non fusionnée ; branche de preuve de la revue non fusionnée.
- **À vérifier sur appareil réel** : rien à ce stade, faute de code.
- **Tests** : aucun test applicable (plan et documentation).

## Performance / ressources

- Lectures ciblées, sans agent délégué. Durée et coût : NON VÉRIFIABLE.

## Fichiers modifiés, commit, état Git

- **Fichiers** : ce rapport ; `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md` ; `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md` ; `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md` ; `docs/KODJO-Programme-bornage-routines-2026-12-10.md` ; `docs/KODJO-Paliers-reconciliation-2026-12-10.md`.
- **Commit et état Git** : voir le message de livraison.
