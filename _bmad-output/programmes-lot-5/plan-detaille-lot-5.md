# Programmes, lot 5 — Paliers, premier lot : paramètres d'exécution — plan détaillé (à approuver)

- **Statut** : [plan soumis à l'approbation de Hermann — remplacé le 14/12/2026 : approuvé, réponses de Hermann à Q5-4 à Q5-7 dans `spec-programmes-lot-5.md`.] **Aucun code du lot 5 n'est écrit** avant son approbation (plan directeur : « un plan détaillé propre, soumis à revue, précède le code »).
- **Sources** : plan directeur (PR #475, `ee597b0c3`), lot 5 et préalables P5-A, P5-B ; D-629, D-633, D-668, D-669 (A01, A04, A08, A09, A10, P1, P2, P3), D-671 (A-P1, A-P2, A-P3), D-674 ; Q5-1 (close par D-674), Q5-2 et Q5-3 (arbitrées le 11/12/2026, A) ; réconciliation des paliers (`docs/KODJO-Paliers-reconciliation-2026-12-10.md`, § 2) ; conception du 4/12 § 6 (paramètres éligibles, D-666) ; CE-PROG-04 ; Figma PROG 14 `13973:25338`, PROG 14b `13993:25406`.
- **Base** : branche `programmes/lot-4-plan-programme-20261212` (`846f8f2ee`), qui empile les lots 1, 2, 2b, 3 et 4. Les lots 1 à 4 ne sont pas encore fusionnés dans `main` (précondition du plan directeur pour démarrer le lot 5 ; voir Q5-8).
- **Code relu le 12/12/2026** (sur la base ci-dessus) : `ExecutionScreen.tsx` l.260–271 (`prepare` au montage), l.507–542 (`start` : lien d'origine, sinon `autoAttachment` au départ), l.618–631 (préparation des séances d'un parcours pour l'aperçu) ; `ExecutionService.ts` l.224–234 (`prepare` : `createSessionSnapshot`, `createExecutionSnapshot`, compilation), l.240–268 (`start(prepared, occurrence?)` : instantané stocké tel quel), l.380–415 (`findRecovery`, `resumeRecovered` → `load` : instantané relu) ; `PlanningService.ts` l.1004–1024 (`autoAttachment`) ; `ReminderOpenGate.tsx` (`sessionId` seul, même route que le catalogue) ; `SessionRepository.update` (activités fusionnées par identité : identifiants stables) ; `structure.ts` (circuits et cycles identifiés).

---

## 1. Fermeture de P5-A — contexte de lancement et prescription

### 1.1 Constat sur le code actuel

| Point | Code actuel | Conséquence pour le lot 5 |
|---|---|---|
| Préparation | `prepare(sessionId)` fige la séance du Catalogue au montage de l'écran d'exécution, sans contexte (`ExecutionScreen` l.263). | Le palier doit être connu **avant** `prepare` : il faut résoudre le contexte d'abord. |
| Rattachement automatique | Calculé au **départ** (`start`, l.522) : créneau autonome du jour, même séance, non commencé, non expiré, parcours exclu ; tri par proximité horaire, puis heure prévue, puis routine la plus ancienne (`PlanningService` l.1004–1024). | Il est déplacé **avant** `prepare` (mêmes règles, même fonction), puis **revalidé au départ**. |
| Rappel | `ReminderOpenGate` ouvre `/execution` avec le seul `sessionId` (même chemin que le catalogue). | Même traitement que le catalogue : rattachement automatique éventuel, aucune règle nouvelle. Le rappel d'un parcours ouvre sa première séance seule, hors planification (parcours non éligible) : inchangé. |
| Agenda | `origin` (routine, clé, rang, date attendue) transmis à `start` (l.513–519). | Le lien explicite sert à la résolution avant `prepare`. |
| Parcours | Les séances suivantes sont lancées avec `chain` et le même `origin` ; l'aperçu prépare chaque séance (l.624). | Chaque séance du parcours est préparée avec le même lien et son rang. |
| Reprise | `resumeRecovered` → `load(executionId)` relit l'instantané enregistré ; `prepare` n'est pas appelé. | **Hypothèse du plan directeur confirmée par le code** : la reprise relit l'instantané, jamais reconstitué. |
| Contrôle du lien au départ | `OccurrenceUnavailableError` si l'occurrence a disparu ou bougé (lot 1, T3). | Conservé. |

### 1.2 Flux retenu

1. **Résolution du contexte** (`resolveLaunchContext`, nouveau, dans `features/programs`) : lien explicite (Agenda, parcours) ; sinon, pour une séance seule sans chaîne, `planning.autoAttachment(sessionId, maintenant)` ; sinon « hors planification ».
2. **Palier applicable** : routine du lien avec paliers → si l'occurrence est **déjà commencée** (parcours entamé), le palier **figé à son départ** (nouvelle colonne `routine_occurrences.level_id`) ; sinon le **palier actif au lancement** (dérivation pure, § 2), y compris pour un rattrapage (Q5-2 A).
3. **Application** (`applyLevel`, pur) : copie de la séance de référence où seules les valeurs des paramètres suivis sont remplacées par celles du palier ; aucune modification structurelle. Paramètre devenu incompatible (élément retiré, mode changé) : signalé, puis confirmation « Lancer sans ce paramètre » tracée (A-P3).
4. `prepare(sessionId, context)` : `createSessionSnapshot` / `createExecutionSnapshot` sur la séance appliquée ; la séance préparée **porte** le lien, le palier et une empreinte du contexte.
5. **Départ** : `start(prepared)` relit le contexte (rattachement et palier) ; s'il a changé (minuit franchi, créneau commencé ailleurs, passage consolidé entre-temps), **rien n'est lancé** : la séance est préparée de nouveau, l'aperçu se met à jour et l'utilisateur relance (choix C34). Le lien vient uniquement de la séance préparée : un lancement pour une autre occurrence est impossible par construction (la signature de `start` ne prend plus de lien séparé).
6. À la création de l'Exécution : `executions.level_id` (palier appliqué) ; au départ de l'occurrence, `routine_occurrences.level_id` (palier figé du créneau, pour les séances restantes d'un parcours).

Le moteur générique d'exécution (`transition`, compilation, plan exécutable) et la séance de référence ne sont pas modifiés.

### 1.3 Critères de fermeture (tests nommés ; S : service, É : écran, i : intégration base réelle)

| # | Scénario | Attendu | Niveau |
|---|---|---|---|
| P5A-1 | Catalogue, aucune occurrence éligible | Référence seule ; aucun palier ; « Hors planification » inchangé | S, É |
| P5A-2 | Catalogue, rattachement automatique à une routine qui a des paliers | Palier actif appliqué dans l'aperçu et l'instantané ; lien enregistré | S, É, i |
| P5A-3 | Plusieurs créneaux concurrents | Même choix que l'actuel `autoAttachment` (proximité, heure prévue, ancienneté) ; palier de la routine choisie | S |
| P5A-4 | Rappel d'une séance autonome ; rappel d'un parcours | Autonome : comme P5A-2 ; parcours : première séance, hors planification (existant) | É |
| P5A-5 | Changement entre l'aperçu et le départ | Rien n'est lancé ; nouvelle préparation, aperçu mis à jour ; jamais d'instantané incohérent | S, É |
| P5A-6 | Rattrapage avant puis après une transition de palier | Palier actif au lancement dans les deux cas (Q5-2 A) ; la date de l'occurrence sert au rattachement | S, i |
| P5A-7 | Parcours commencé avant un passage de palier, séances suivantes | Palier figé au départ de l'occurrence pour les séances restantes ; aucune déduction depuis l'instantané de la première séance | S, i |
| P5A-8 | Reprise d'une exécution interrompue | Instantané enregistré relu, `prepare` non appelé | S |
| P5A-9 | Lien de `prepare` ≠ occurrence lancée | Impossible : `start` n'accepte que la séance préparée | S |
| P5A-10 | « Avant la séance » | Aperçu identique à l'instantané lancé (empreinte) | É |
| P5A-11 | Paramètre suivi incompatible | Signalement, confirmation, événement tracé lié à l'exécution | S, É |

---

## 2. Fermeture de P5-B — garanties temporelles du passage

### 2.1 Dérivation pure et chronologique

`deriveLevelPassages(input) → { active, passages[] }`, sans écriture, depuis le **dernier passage enregistré** jusqu'à **aujourd'hui**. Entrées : paliers ordonnés et valeurs de passage ; nature et ses changements datés (A-P2) ; calendrier versionné (T1 : repos intégrés / insérés, transitions de phase réelles) ; créneaux complétés de la routine avec le palier appliqué (`executions.level_id`) ; passages manuels.

| Nature | Règle |
|---|---|
| Manuel | Aucun passage dérivé ; passage par l'action du Journal. |
| Après une durée (jours ou semaines, D-669 A09) | Comptée depuis l'activation ; s'écoule en repos intégré, suspendue en repos inséré ; une échéance pendant un repos prend effet au premier jour actif (A04). |
| Après N séances | Créneaux **complétés** à ce palier ; partiels, arrêtés, manqués, supprimés exclus (A09) ; un créneau complété un jour de repos compte (D-674, Q5-1). |
| À la transition de phase | Un palier par transition réelle (premier jour d'une phase différente) ; reprise de la même phase après un repos : pas de passage (D-668). Devient Manuel si les phases sont supprimées ou la routine détachée (A10). |
| Dernier palier | Aucun passage : la routine y reste (D-668). |

### 2.2 Plusieurs échéances dans un même repos (A04, Q5-3 A)

Exemple daté (repris du plan directeur) : palier P1 de 3 jours activé le 29, repos intégré du 1er au 7, application fermée pendant le repos. Échéances brutes : le 2 (P1 → P2) et le 5 (P2 → P3).

| Événement | Résultat |
|---|---|
| Échéances du 2 et du 5, dans le repos | **Un seul passage** : P2, **date d'effet le 8** (premier jour actif) |
| Palier suivant | P2 compte ses 3 jours **à partir du 8** : passage à P3 le **11** |
| Réouverture le 12 | Passages enregistrés : P2 (effet le 8, constat le 12), P3 (effet le 11, constat le 12) |
| Fin du programme | Inchangée en repos intégré ; on peut finir sans atteindre le dernier palier (accepté, Q5-3) |

### 2.3 Changement de nature (A-P2)

- Les passages dérivés de l'**ancienne** nature jusqu'à la veille sont **consolidés avant** la modification, dans la même transaction (T3).
- Le palier actif reste actif ; le compteur de la nouvelle nature part de son activation.
- Un seuil déjà atteint au moment du changement ne crée **aucun passage daté avant le changement** ; le passage dû sous la nouvelle nature prend effet **au plus tôt le jour du changement**.
- **Date d'application du changement** : jour de l'enregistrement (aucune règle de « demain » écrite pour la nature ; la règle « demain si commencé » de P8 vise le calendrier). Isolée en **Q5-6** avec cette proposition.

### 2.4 Mutation du calendrier après des passages non constatés

Consolidation avant l'écriture de la nouvelle version (même transaction) ; les passages passés sont inchangés (T1 : jours protégés).

### 2.5 Consolidation

Points d'écriture : lancement (`start`), modification de la nature, des paliers ou du calendrier, détachement, suppression des phases, passage manuel. Idempotente : un passage est identifié par (routine, palier atteint) ; une consolidation répétée ou concurrente ne crée pas de doublon (clé unique). Aucune tâche de fond. Lecture sans écriture partout ailleurs (Agenda, Journal, écran du programme, `prepare`).

### 2.6 Critères de fermeture

| # | Scénario | Niveau |
|---|---|---|
| P5B-1 | Durée en repos intégré (s'écoule) et inséré (suspendue) | S |
| P5B-2 | Deux échéances dans un repos : un passage le 8, suivant le 11 ; dates d'effet et de constat | S, i |
| P5B-3 | Après N séances : complétés seulement ; séance un jour de repos comptée ; partielle non | S |
| P5B-4 | Transition de phase réelle ; reprise de la même phase sans passage ; phases supprimées → Manuel | S |
| P5B-5 | Changement de nature avec seuil déjà atteint : aucun passage antérieur au changement ; consolidation préalable | S, i |
| P5B-6 | Nouvelle version du calendrier : passages antérieurs inchangés | S, i |
| P5B-7 | Consolidation concurrente sur deux connexions : aucun doublon | i |
| P5B-8 | Dernier palier : aucun passage | S |

---

## 3. Données (migration 053)

| Table / colonne | Contenu | Données existantes |
|---|---|---|
| `routine_levels` (nouvelle) | `id` (stable), `routine_id` (cascade), `position`, `name` (facultatif), `pass_value`, `pass_unit` (`DAY`, `WEEK`, `SESSION` ; nul pour Manuel et Transition), `created_at` | aucune ligne |
| `routine_level_natures` (nouvelle) | `routine_id`, `effective_from`, `nature` (`MANUAL`, `DURATION`, `SESSIONS`, `PHASE_TRANSITION`) — historique daté (A-P2) | aucune ligne |
| `routine_tracked_parameters` (nouvelle) | `id`, `routine_id`, `session_id`, `element_id` (activité ou circuit, identifiant stable), `parameter_key`, `added_on`, `last_reference_json` (dernière référence prise en compte, § 2.6), `position` | aucune ligne |
| `routine_level_values` (nouvelle) | `level_id`, `parameter_id`, `value_json` ; ligne absente = « — » (distincte d'une valeur) | aucune ligne |
| `routine_level_passages` (nouvelle) | `routine_id`, `level_id` (unique par routine), `effective_on`, `noted_at`, `origin` (`RULE`, `MANUAL`), `reference_json` (référence d'époque relevée à l'activation) | aucune ligne |
| `routine_level_events` (nouvelle) | `id`, `routine_id`, `kind` (`ACTIVE_EDITED`, `ALIGNED`, `PARAMETER_DROPPED`), `execution_id` (nullable), `payload_json` (anciennes et nouvelles valeurs, paramètre écarté), `at` | aucune ligne |
| `routine_occurrences` + `level_id` | palier figé au départ du créneau (parcours) | nul |
| `executions` + `level_id` | palier appliqué à l'exécution (comptage « à ce palier ») | nul |

Contraintes : aucune occurrence passée ou commencée ni aucune exécution modifiée ; migrations 001 à 052 inchangées ; test depuis 52 avec données, chaîne complète rejouée.

## 4. Matrice et écrans

- **Matrice** (CE-PROG-04, PROG 14, sans la section Planification) : feuille croix / titre / coche ; en-tête « Passer au palier suivant » (Manuel, Après une durée, Après N séances, À la transition de phase si le programme a des phases) ; lignes par paramètre suivi groupées par élément ; colonne Référence en lecture seule ; ligne « Passage après » (durée, séances) ; palier actif lavande « actif », passés grisés ; ▲ ▼ ou « modifié » sans fond coloré ; « + Paramètre » ; « + Ajouter un palier » ; au-delà de 4 paliers, défilement horizontal, libellés fixes.
- Opérations : premier palier = référence ; nouveau palier = copie du précédent ; ajout en fin, insertion, suppression (actif et passés non supprimables) ; valeurs passées en lecture seule ; référence non modifiable ; modification du palier actif tracée et appliquée aux seules occurrences non commencées.
- **Paramètres suivis** (PROG 14b) : séances puis éléments repliables ; seuls les réglages éligibles (§ 6 de la conception, D-666), dans l'ordre du référentiel ; coche bleue.
- **Ligne « Paliers [Aucun | synthèse] »** dans la planification d'une routine rattachée ; **section Paliers** de la carte de routine (lot 4) avec synthèse et « Modifier › ».
- **Journal** : palier actif et action « Passer au palier suivant » (passage manuel, consolidé) ; **Agenda** : mention du palier, sans action. [Précisé le 16/12/2026 (recette, points 64 et 65 ; Hermann : « Il faut les deux... afficher les paliers tels qu'ils seront, et en gardant l'identification du palier actif » ; « On n'a pas vraiment besoin d'un repère palier actif dans l'agenda ») : chaque créneau du jour et à venir mentionne le palier projeté à sa date, selon la règle de passage ; « Après N séances » compte chaque créneau planifié non commencé comme une séance faite ; aucun repère du palier actif dans l'Agenda ; le palier actif (Journal, matrice, ligne « Paliers ») reste celui de la dérivation réelle. Mention du palier actif d'aujourd'hui sur tous les créneaux — remplacée.]
- Textes : « franchi », jamais « validé » ; aucune couleur verte ou rouge pour les écarts.

## 5. Paramètres éligibles et Distance (F08)

- Relevé du 12/12/2026 : sur `main` (`a8f26feb5`), `ExecutionMode = "DURATION" | "REPETITIONS"` : **Distance n'est pas sur `main`**. Sur la base du lot (chaîne de recette), `ExecutionMode` comprend `"DISTANCE"`.
- Éligibles au lot 5 : mouvement (autre niveau), nombre de séries, objectif (durée, répétitions ; **distance selon Q5-4**), tableau des séries variables (en bloc), charge, pause ; circuit et cycle : nombre de tours ; AMRAP, For time, Death by, EMOM : réglages éligibles du § 6. Non éligibles : GPS, mesure du résultat, structure, guidage ; répétition et grille des séances (lot 6).

## 6. Étapes de livraison

| Étape | Contenu | Tests |
|---|---|---|
| 5A | Migration 053, dépôt, modèle des paliers, dérivation pure des passages, consolidation transactionnelle | P5B-1 à P5B-8 |
| 5B | Résolution du contexte, `applyLevel`, `prepare` / `start` avec contexte, palier figé de l'occurrence, incompatibilités | P5A-1 à P5A-11 |
| 5C | Matrice (PROG 14) et paramètres suivis (PROG 14b) | É : opérations, lecture seule, ▲ ▼ |
| 5D | Ligne « Paliers », carte de routine, Journal (passage manuel), Agenda | É |
| 5E | Rapport, synchronisation code / documentation, liste des vérifications iPhone | — |

## 7. PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : moteur générique d'exécution ; séance de référence ; règles de `autoAttachment` ; reprise d'une exécution ; rattachement « Hors planification » ; lots 1 à 4.
- **CHANGE** : moment du rattachement automatique (avant `prepare`, revalidé au départ) ; `prepare` reçoit un contexte ; `start` prend le lien de la séance préparée.
- **FORBIDDEN** : planification par palier (lot 6) ; retour à un palier antérieur (A08) ; démarrage différé (P3) ; confirmation de passage ; tâche de fond ; conversion silencieuse d'un rattrapage en ancien palier.

## 8. Choix proposés (à confirmer)

| # | Choix | Raison |
|---|---|---|
| C34 | Contexte changé entre l'aperçu et le départ : rien n'est lancé, l'aperçu est recalculé, l'utilisateur relance. | « Aperçu identique à ce qui sera lancé » ; cas rare (minuit, créneau commencé ailleurs). |
| C35 | Paramètre incompatible : alerte native « Lancer sans ce paramètre » / « Annuler », événement tracé. | A-P3 fixe la confirmation, pas le rendu. |
| C36 | Palier figé d'un parcours commencé porté par l'occurrence (`routine_occurrences.level_id`). | P5-A : contexte conservé pour les séances restantes, sans le déduire de l'instantané. |

## 9. Questions à arbitrer avant le code (Hermann)

| # | Question | Proposition |
|---|---|---|
| Q5-4 | Distance n'est pas sur `main`. L'objectif en distance est-il éligible au lot 5 ? | **A (recommandé)** : oui, puisque la base du lot contient Distance ; il n'est proposé que si le mouvement est en mode Distance. **B** : non, ajouté quand Distance sera sur `main`. |
| Q5-5 | Paramètre ajouté en cours de programme : palier actif et futurs initialisés à la référence (réconciliation § 2.4, « à confirmer »). | **A (recommandé)** : oui ; paliers passés « — ». |
| Q5-6 | Date d'application d'un changement de nature de passage. | **A (recommandé)** : le jour de l'enregistrement ; aucun passage daté avant. **B** : le lendemain si la routine a commencé. |
| Q5-7 | Une routine rattachée sans paliers peut-elle en recevoir après avoir commencé ? | **A (recommandé)** : oui ; le premier palier est actif dès l'enregistrement (référence d'époque relevée ce jour). |
| Q5-8 | Préconditions du plan directeur : lots 1 à 3 fusionnés dans `main` avant le lot 5. Les lots sont empilés sur des branches non fusionnées. | **A (recommandé)** : développer le lot 5 empilé sur le lot 4 (même mode que les lots 2b à 4), fusions dans l'ordre plus tard. **B** : attendre les fusions. |

## 10. Synchronisation code / documentation (prévue)

- Classe A pour les règles écrites (réconciliation § 2, D-668, D-669, D-671, D-674, Q5-2, Q5-3).
- Les réponses à Q5-4 à Q5-8 seront recopiées textuellement dans la spec du lot ; report au registre (chapitre 07) préparé, non appliqué tant que la documentation n'est pas fusionnée.
