# **Validé.** | — |**Validé.** | — |**Validé.** | — |2026-12-10 — PROGRAMME-PALIERS-PLAN-V2 — Plan de développement : programmes, phases, repos, paliers

## Mission

- **Identifiant** : PROGRAMME-PALIERS-PLAN-V2.
- **Objectif** : refaire le plan de développement à partir de la documentation fusionnée, puis s'arrêter en `PLAN_READY_FOR_REVIEW`. Aucun code avant `PLAN_APPROVED`.
- **Demande** : Hermann, 10/12/2026 (« Tu peux passer au plan de développement »).
- **Remplace** : le plan du 10/12 (`2026-12-10_PROGRAMME-PALIERS-PLAN.md`, branche `plan/programmes-phases-paliers-20261210`, commit `9dc0d1a4`). Ce plan avait été rédigé avant la revue indépendante et les décisions D-669 à D-672. Il est conservé sur sa branche, sans modification.
- **Branche** : `plan/programmes-paliers-20261210-v2`, créée depuis `main` = `a8f26feb`.

## Référentiel

**Décisions** (registre, chapitre 07) : D-628 à D-635 et D-668 à D-672. En cas de conflit, la règle la plus récente l'emporte : D-633 sur D-628 à D-632, et D-670 sur le décalage en bloc de D-633.

**Documents :**
- `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md` : repos, phases, mutations M1 à M8, propositions P1 à P9 validées ;
- `docs/KODJO-Programme-bornage-routines-2026-12-10.md` : matrice B01 à B24 ;
- `docs/KODJO-Paliers-reconciliation-2026-12-10.md` : contenu retenu des paliers ;
- chapitre 13 : CE-PROG-02-C (écran du programme) et CE-PROG-04 (matrice).

**Figma**, nœuds cités par D-633 :
- PROG 13 et PROG 16 à 21 ;
- PROG 14 et 14b ;
- planification avec paliers.

**Revue indépendante** (`75bd7c10`) : constats B01 à B06 et I01 à I08, scénarios C01 à C22.

## Suivi des constats de la revue

| Constat | État | Preuve |
|---|---|---|
| B01, B02, I01, I07, M01 | Corrigés (doc) | PR #470 |
| B03, B04 | Corrigés (doc) | Calendrier, D-670 (PR #472) |
| B05, I06 | Corrigés (doc), sauf les points A-P1 à A-P3 ci-dessous | D-671 (PR #474) |
| B06 | Partiel : brouillon et « Terminer la phase » réglés (D-669 A07, D-670). « Enregistrer » arbitré (A-E1). Échéance ferme intégrée aux lots 1 et 3 ; son rendu est en conception par Hermann (A-E2) | A-E1, A-E2 |
| I02, I03 | Corrigés (doc) | D-672 (PR #474) |
| I04 | La règle existe (D-634) ; elle s'applique ici à l'écran du programme | Lot 3 |
| I05 | Traité par ce plan (besoins de données) | § Migration |
| I08 | Corrigé : une seule confirmation, celle de l'action « Terminer la phase » | D-633, D-670 |

## PLAN

### TÂCHE

PROG-PPR. Les numéros de tranche `Txx-Sxx` seront fixés à la création des Issues, une Issue par lot.

### COMPRÉHENSION

**Existant** (vérifié dans le code sur `main` `a8f26feb`) :
- `Program` porte nom, objectif, `startDate`, `endDate`, suivi de la douleur et `terminatedAt`. Une routine est rattachée par `routines.program_id`. L'appartenance d'une occurrence au programme se calcule par date (`programMembership.ts`, RM-275).
- Les occurrences sont calculées (`occurrences.ts`). Seules les exceptions sont stockées (`routine_occurrences`). Les rappels sont reconstruits entièrement par `ReminderScheduler.refresh()`.
- Le contenu d'une séance est figé au lancement : `ExecutionService.prepare(sessionId)` charge la séance, puis appelle `createSessionSnapshot(session)`. `prepare` ne reçoit pas l'occurrence : elle n'est connue qu'à `start(prepared, occurrence?)`, sous la forme d'un `OccurrenceLink` (routine, clé d'occurrence, rang).
- L'écran du programme est une feuille iOS (`ProgramSheetScreen.tsx`). Il n'existe ni phase, ni repos, ni palier.
- La base est à la version 45 sur `main`. **Les versions 46 à 49 sont déjà prises par d'autres branches non fusionnées** (`feat/distance-lot-1-socle-exercice-libre`, `feat/formats-presentation-champs`, etc.). Le numéro de migration de chaque lot est donc fixé au moment du codage : version de `main` + 1.

**Cible.** Ce sont les règles des documents du référentiel. Ce plan n'en crée aucune.

### DÉCOUPAGE EN LOTS

Chaque lot est livré par sa propre PR vers `main`. Une PR comprend :
- le rapport de mission ;
- le contrôle de synchronisation code / doc ;
- la liste des vérifications à faire sur iPhone.

Les lots 3, 4 et 5 demandent une validation visuelle par Hermann.

#### Lot 1 — Modèle, calendrier du programme, repos dans les occurrences (domaine et données)

- **Domaine** :
  - `Program.ts` : ajouter le réglage de périodes, le repos, la durée prescrite et les phases.
  - `ProgramStructure.ts`, nouveau : types, validation (1 ≤ durée de repos < cadence ; compatibilité D-632) et compatibilité des réglages.
  - `programCalendar.ts`, nouveau, fonctions pures :
    - placement des repos (calendrier § 2) ;
    - fin calculée en inséré ;
    - dates effectives des phases et fractions (P3, P4) ;
    - transitions réelles (une reprise après un repos n'en est pas une) ;
    - conséquence affichée dans la phrase de réglage ;
    - jours actifs.
  - `phaseMutations.ts`, nouveau, fonctions pures M1 à M8 :
    - ajout (P5, A05) ;
    - suppression (P6, A10) ;
    - changement de durée avec les deux choix de D-670 ;
    - « Terminer la phase » (calendaire, ou glissant selon P7) ;
    - refus de changer de mode (M8) ;
    - échéance ferme (A-E2) : toute mutation qui déplacerait la fin rend l'option concernée indisponible, avec la raison du conflit (D-669 A01, D-670).
    Chaque mutation retourne le nouvel état et la liste de ses conséquences, que l'écran affiche.
- **Persistance** : nouvelle migration, dont l'indicateur d'échéance ferme du programme ; `SqliteProgramRepository` et le port `ProgramRepository`.
- **Occurrences** : dans `occurrences.ts`, une routine rattachée ne produit aucune occurrence un jour de repos de son programme. Le passé et les occurrences commencées ne changent pas. Une modification de repos ne s'applique qu'à partir du lendemain (P8). Les rappels suivent, puisqu'ils sont calculés à partir des occurrences.
- **Rappels** : `ProgramService` appelle `refreshReminders` après toute écriture qui change des occurrences. Ce n'est pas le cas aujourd'hui pour `setRoutineProgram`.

#### Lot 2 — Bornage strict des routines (D-635, D-669 A11)

- `ProgramService.ts`, `PlanningService.ts`, `programMembership.ts`, `programWindow.ts`.
- Bornes liées ou propres : un indicateur par borne. Une borne liée suit le programme ; une date propre ne bouge pas et l'incohérence est signalée.
- `OutsidePeriodDialog.tsx` devient « Ajuster les dates » / « Annuler » (O6), avec le nombre d'occurrences retirées (O1). Le dialogue « Aucune séance dans le programme » propose Modifier les dates / Annuler (B21).
- Les dates sont bornées dans l'éditeur de planification (O2), y compris depuis le Journal (B13).
- Détachement : les bornes liées deviennent propres ; un passage « À la transition de phase » devient Manuel. Ce second point arrive avec le lot 5.
- **Lot 2b** (PR séparée) : recouvrements. Une collision est la même séance de référence le même jour (O3). Elle est signalée, jamais supprimée ni fusionnée automatiquement (B14 à B16, B22, B23).

#### Lot 3 — Écran du programme en plein écran (D-633, D-634, D-670, CE-PROG-02-C)

- La feuille est remplacée par un écran plein écran au gabarit de la composition : en-tête fixe (croix et titre), « Enregistrer » en bas, bouton « + » flottant. La route `app/program-sheet.tsx` passe en présentation plein écran.
- Zone de contexte : nom, puis Début, Durée et Fin. Début et Fin ouvrent le calendrier natif ; Durée ouvre une roue native `@expo/ui` à deux colonnes. Durée et Fin se recalculent l'une l'autre.
- Échéance ferme (A-E2) : un interrupteur dans les modales de sélection de la date de fin et de la durée, et un astérisque ou un symbole à côté de la fin quand elle est ferme. Le rendu exact attend la conception de Hermann (autre session) et sa maquette Figma ; cette partie du lot 3 en dépend.
- Phrase de réglage : un composant « Valeur modifiable » par valeur, avec la conséquence entre parenthèses. L'option « inséré » est grisée si elle est incompatible.
- Phases :
  - cadre « Sans phase » ;
  - ajout, avec le bouton désactivé et une invitation si le programme est trop court ;
  - suppression ;
  - changement de durée, avec un dialogue natif à deux choix (D-670) ;
  - « Terminer la phase » : confirmation et choix dans le même dialogue. S'il existe un brouillon, Enregistrer ou Annuler est demandé d'abord (A07).
- Bouton « + » : ajouter une phase, rattacher une routine (flux du lot 2), planifier une séance (flux existant `/planning?programId`).
- Cartes de phase et de routine. La section Paliers affiche « Aucun » jusqu'au lot 5.
- Marges D-634 sur cet écran : le premier et le dernier élément doivent pouvoir être affichés et touchés en dehors de « Enregistrer » et du « + ». L'extension aux autres écrans est tracée, hors de ce lot.
- Fichiers : `src/features/programs/` (nouvel écran et composants), `programPresentation.ts`, `programPeriod.ts`, i18n.

#### Lot 4 — Plan du programme (D-633, D-672)

- Moteur pur `programPlanModel.ts`. Il produit :
  - les périodes, les colonnes et les repos ;
  - les barres de routine ;
  - une marque par séance (états de l'Agenda D-599, séance supprimée en gris) ;
  - le comptage des séances réalisées et prévues, et les durées ;
  - les couleurs de la frise à la semaine.
- Rendu des trois vues : frise au jour (6 semaines), frise à la semaine (13 semaines), calendrier (un mois). C'est un composant sur mesure (chapitre 12).
- Navigation :
  - flèches ou glissement horizontal, d'une semaine pour les frises et d'un mois pour le calendrier ;
  - arrêt aux bornes du programme, avec la flèche grisée ;
  - vue mémorisée par programme, en dehors du brouillon ;
  - sélection conservée quand on change de vue.
- La sélection d'une phase ou d'une routine affiche sa carte (lot 3).

#### Lot 5 — Paliers, premier lot : paramètres d'exécution (D-629, D-633, D-668, D-669, D-671, CE-PROG-04)

- **Données** :
  - la nature de passage de la routine ;
  - les paliers ordonnés, avec un identifiant stable, un nom facultatif et une valeur de passage ;
  - les paramètres suivis ;
  - la valeur de chaque paramètre suivi pour chaque palier ;
  - le journal des événements (activation, franchissement, alignement, exécution sans paramètre).
  Le palier actif se déduit du journal.
- **Moteur de passage**, en fonctions pures :
  - Manuel ;
  - Après une durée, en jours ou en semaines. Le temps s'écoule pendant un repos intégré et il est suspendu pendant un repos inséré ; un passage qui échoit pendant un repos s'applique au premier jour actif (A04) ;
  - Après N séances, en créneaux complétés (A09) ;
  - À la transition de phase : un palier par transition réelle (D-668). Ce choix est indisponible sans phases, et il devient Manuel à la suppression des phases (A10) ou au détachement de la routine.
  - Le dernier palier est conservé jusqu'à la fin de la routine.
  - Le passage est évalué de façon paresseuse, à la lecture (Agenda, Journal, écran du programme, lancement) : aucune tâche de fond n'est ajoutée.
- **Application** : au lancement depuis une occurrence d'une routine qui a des paliers, les valeurs du palier actif remplacent celles de la référence, pour les seuls paramètres suivis, avant `createSessionSnapshot`. Cela demande de passer l'`OccurrenceLink` à `prepare`, qui ne le reçoit pas aujourd'hui. L'instantané reste figé (D-536).
- **Séance de référence modifiée** (D-653) :
  - changement signalé (ancienne et nouvelle valeur) ;
  - alignement explicite seulement ;
  - incompatibilité à résoudre, ou exécution sans le paramètre, confirmée et tracée.
- **Écrans** :
  - matrice PROG 14 et paramètres suivis PROG 14b, sans la section Planification (second lot) ;
  - ligne « Paliers » de la planification ;
  - section Paliers de la carte de routine ;
  - mention du palier dans le Journal (avec le passage manuel) et dans l'Agenda (sans action) ;
  - flèches ▲ ▼ et mention « modifié ».
- **Interaction avec Distance et GPS** : le référentiel des paramètres éligibles touche `ExecutionParameters`, que modifie aussi `feat/distance-lot-1-socle-exercice-libre`. Il faut repartir de `main` à jour au moment du lot 5.

#### Lot 6 — Paliers, second lot : planification par palier (D-669 P1)

Répétition et grille des séances par palier : ancrage, exception incompatible, rang de rotation (réconciliation, § 2.9). Ce lot aura son propre plan détaillé, soumis à revue après le lot 5.

**Hors périmètre :**
- démarrage différé d'une routine (P3) ;
- retour arrière sur un palier (A08) ;
- continuer une routine hors du programme ;
- repos ponctuel (D-630, aucun point d'entrée à l'écran) ;
- étape 3 de la PR #464 ;
- application de D-634 aux autres écrans.

### ORDRE

Lot 1, puis 2, 3, 4, 2b, 5 et 6. Le lot 2b peut être fait en parallèle du lot 3 ou 4, sur une branche distincte. Le lot 5 dépend des lots 1 et 3 (cartes, transitions) et des règles A-P1 à A-P3 (validées).

### MIGRATION / DONNÉES

Besoins fonctionnels (I05) et proposition de schéma, à confirmer au codage de chaque lot. Un numéro par lot, fixé au moment du codage.

| Lot | Table | Contenu | Valeurs des données existantes |
|---|---|---|---|
| 1 | `programs` + | `period_mode` (`SLIDING`/`CALENDAR`), `period_days` | `SLIDING`, 7 |
| 1 | `programs` + | `rest_days` (null = sans repos), `rest_every`, `rest_every_unit` (`DAY`/`WEEK`, unité d'origine conservée), `rest_integration` (`INTEGRATED`/`INSERTED`) | null |
| 1 | `programs` + | `duration_days` (L prescrite ; `end_date` reste stockée et est recalculée en inséré, ce qui préserve les requêtes de RM-275) | `end_date − start_date + 1` |
| 1 | `program_phases` (nouvelle) | `id`, `program_id` (suppression en cascade), `position` (ordre stable), `name`, `period_count`, `day_adjustment` (jours retirés par « Terminer la phase » ou ajoutés à la phase suivante, D-670), dates de création et de modification | aucune ligne |
| 2 | `routines` + | `start_linked`, `end_linked` | 1 si la borne est égale à celle du programme, sinon 0 |
| 2b | à préciser | Choix « garder les deux » d'une collision (B16) | — |
| 4 | `programs` + | `plan_view` (null, `DAY`, `WEEK`, `MONTH`) | null |
| 5 | `routines` + | `step_rule` (`MANUAL`/`DURATION`/`COUNT`/`PHASE`), `step_rule_unit` (`DAY`/`WEEK`) | null : sans palier |
| 5 | `routine_steps` | `id`, `routine_id`, `position`, `name`, `transition_value` | — |
| 5 | `routine_tracked_parameters`, `routine_step_values` | Paramètre suivi (élément, clé) ; valeur par palier (JSON typé) | — |
| 5 | `routine_step_events` | `id`, `routine_id`, `step_id`, `kind`, `effective_on`, `origin` (règle ou action), `occurred_at` | — |

**Contraintes :**
- L'objectif reste stocké, mais il n'est plus affiché ni saisi.
- Aucune migration ne modifie des occurrences passées ou commencées, ni des exécutions.
- Les routines qui débordent déjà du programme (héritage de D-564) ne sont pas modifiées par la migration. Le dialogue de D-635 (« Ajuster les dates » / « Annuler ») s'affiche à leur prochaine modification ou à celle du programme (A-E3).

### TESTS PRÉVUS

**Jest, domaine pur :**
- `programCalendar` : exemples E1 à E4 du calendrier ; exemples de D-631 (A : 8 + 2 semaines ; B : 10 + 2 semaines) et de D-632 (28 jours, 31 jours, refus, 35 jours) ; P2 (troncature) ; P3 et P4 (fractions) ; C04 à C09.
- `phaseMutations` :
  - P5 sur 9 semaines (5 + 4, puis 5 + 2 + 2, puis 5 + 2 + 1 + 1, puis ajout désactivé) ;
  - A05 ;
  - P6 et M4 avec A10 ;
  - D-670 (les deux choix, dernière phase, échéance ferme) ;
  - M7, en calendaire et en glissant ;
  - M8 ;
  - scénarios C02, C03, C10 et C11.
- `occurrences` : aucune occurrence future un jour de repos ; passé et occurrences commencées inchangés ; P8. **Non-régression** : pour une routine sans programme, la sortie est identique avant et après, sur un jeu de routines existantes.
- `programPlanModel` : D-672 (comptage, marques, couleurs, plages, bornes) et C20.
- Moteur de paliers : les quatre natures, A04 (repos intégré et inséré), A09, D-668 (reprise après repos, palier aux valeurs identiques, dernier palier), A10, détachement ; scénarios C14 à C16 et C19.
- Application du palier : seuls les paramètres suivis sont remplacés, l'instantané est figé, l'occurrence commencée reste inchangée ; scénario C17.

**Jest, base de données** (`NodeSqliteDatabase.openInMemory`) : chaque migration depuis la version précédente, avec des données existantes (valeurs par défaut, bornes liées calculées) ; ordre de la chaîne.

**Jest, services** : scénarios B01 à B24 applicables (lots 2 et 2b) ; rappels reconstruits après chaque écriture du programme ; C13.

**Jest, écrans** :
- état vide (C01) ;
- phrase de réglage, valeurs par défaut et option grisée ;
- présence des primitives natives (calendrier, roue `@expo/ui`) sans repli personnalisé (REWORK06) ;
- dialogues de D-670 et A07 (C12) ;
- vues du plan et mémorisation ;
- matrice : ligne « Passage après » selon la nature.

**Sur iPhone** (Jest ne remplace pas ces vérifications) :
- rendu plein écran ;
- roue et calendrier natifs ;
- marges D-634 en fin de défilement (C21) ;
- glissement des frises et du calendrier ;
- programme long et dense ;
- rappels réellement replanifiés après l'ajout d'un repos ;
- palier appliqué à une séance lancée depuis l'Agenda.

### RISQUES / EFFETS DE BORD

- **Moteur d'occurrences** : il est partagé par l'Agenda, le Journal, la Semaine et les rappels. Le test de non-régression sur les routines sans programme est obligatoire.
- **Numéros de migration** : 46 à 49 sont déjà pris par d'autres branches. Il faut fixer le numéro au codage et rejouer la chaîne de migrations complète avant la fusion.
- **Paramètres d'exécution** : le lot 5 et le lot Distance / GPS modifient tous deux `ExecutionParameters`. Il faut faire le lot 5 sur `main` à jour et réutiliser le référentiel de paramètres alors en vigueur.
- **Évaluation paresseuse des paliers** : un passage n'est constaté qu'à la lecture. Les rappels déjà planifiés ne portent pas la mention du palier, ce qui est acceptable puisque le rappel ne montre pas les paramètres. Le comportement est à vérifier sur iPhone.
- **Plan sur mesure** : risque de performance pour un programme long en frise au jour. Il faut virtualiser par plage.
- **Remplacement de la feuille** : la baseline est gelée. Il faut préserver la confirmation de raccourcissement, l'annulation par la croix (`discardModalWork`), le consentement douleur et la suppression du programme.

### PRESERVE / CHANGE / FORBIDDEN

| Élément | Statut |
|---|---|
| Catalogue des programmes (CE-PROG-01, 03), duplication, suppression | PRESERVE |
| Suivi de la douleur et consentement (D-577) | PRESERVE |
| Occurrences des routines sans programme ; rotation x/n ; exceptions ; rattrapage sur 10 jours | PRESERVE |
| `executions.program_id` (D-574) ; protection du passé (D-536) ; instantané figé au lancement | PRESERVE |
| Écran de planification d'une routine | PRESERVE, sauf les bornes de dates (lot 2) et la ligne « Paliers » (lot 5) |
| Écran du programme (feuille, Dates / Durée, ligne d'information) | CHANGE (lot 3) |
| Dialogue hors période Garder / Supprimer / Annuler | CHANGE (lot 2) |
| Objectif du programme | CHANGE : stocké, plus affiché ni saisi |
| Remplacer une primitive native (calendrier, roue, dialogue) par un composant maison | FORBIDDEN |
| Modifier une occurrence passée ou commencée, ou une exécution | FORBIDDEN |
| Implémenter les reports (P3, A08, continuer hors programme, repos ponctuel) ou la planification par palier avant le lot 6 | FORBIDDEN |
| Réintroduire une confirmation du passage de palier, ou une borne de routine liée à une phase | FORBIDDEN |

### AMBIGUÏTÉS

Arbitrées par Hermann le 10/12/2026 : « AE2- à intégrer des à présent. […] Pour le reste, c'est validé » ; puis « D635 est juste » ; « Non par un interrupteur visible à l'écran, ou plutôt dans les modales de sélection de date de fin et de durée, et une astérisque ou un symbole pour le mentionner. Je regarde ça dans une autre session. »

| ID | Question | Décision | Reste ouvert |
|---|---|---|---|
| A-E1 | Conditions d'activation de « Enregistrer » (CE-PROG-02-C, « à compléter ») | Actif dès qu'une modification valide existe ; grisé si le brouillon est invalide (nom vide, incompatibilité) ou s'il n'y a aucune modification. En création, actif dès qu'il y a un nom. **Validé.** | — |
| A-E2 | Marquage d'une échéance ferme (D-669 A01 : « reste à concevoir ») | **Intégrée dès les lots 1 et 3.** Marquage : interrupteur dans les modales de sélection de la date de fin et de la durée (pas sur l'écran), astérisque ou symbole pour la signaler. Effet : D-669 A01 et D-670. | Rendu exact, en conception par Hermann ; bloque seulement cette partie du lot 3 |
| A-E3 | Routines qui débordent déjà au moment de la migration | D-635 inchangé (« Ajuster les dates » / « Annuler », pas de seconde routine). La migration ne modifie rien ; le dialogue s'affiche à la prochaine modification de la routine ou du programme. **Validé.** | — |
| A-P1 | « Créneau complété » pour un parcours de plusieurs séances (revue I06) | Le créneau est complété quand toutes ses séances sont complétées. | Lot 5 |
| A-P2 | Changement de nature de passage en cours de routine (revue I06) | Permis. Le palier actif reste actif, et le compteur de la nouvelle nature part de l'activation du palier actif. Un passage « à la transition » ne compte que les transitions postérieures au changement. | Lot 5 |
| A-P3 | Paramètre suivi d'un élément ensuite supprimé de la séance de référence | Incompatibilité D-653 : signalée ; exécution sans le paramètre, confirmée et tracée. | Lot 5 |

### STATUT

`PLAN_READY_FOR_REVIEW`

---

## Texte proposé pour les Issues (non créées)

> **PROG-PPR — Programmes : phases, repos, bornage, écran, plan, paliers**
>
> **Sources** : D-628 à D-635 et D-668 à D-672 (`main` `a8f26feb`) ; calendrier ; bornage ; réconciliation des paliers ; CE-PROG-02-C ; CE-PROG-04 ; Figma PROG 13, 14, 14b, 16 à 21.
>
> **Lots** :
> 1. modèle et calendrier ;
> 2. bornage (2b : recouvrements) ;
> 3. écran plein écran ;
> 4. plan ;
> 5. paliers (paramètres d'exécution) ;
> 6. planification par palier.
>
> **Critères** :
> - les exemples du calendrier, D-631, D-632, B01 à B24 et C01 à C22 applicables sont couverts par des tests ;
> - aucune régression des routines sans programme ;
> - le rendu des lots 3 à 5 est validé sur iPhone par Hermann.

## Constats, preuves, hypothèses

- **Preuves** :
  - lecture ciblée du code sur `a8f26feb` : `Program.ts`, `ExecutionService.prepare` et `start`, `sessionSnapshot.ts`, `OccurrenceLink` ;
  - version de base 45 sur `main` ; versions 46 à 49 relevées sur les branches distantes par lecture de `constants.ts` ;
  - lecture de la revue indépendante, § 3, 4, 9 et 10.
- **Hypothèses non démontrées** :
  - performance du plan sur un programme long ;
  - comportement de la roue `@expo/ui` à deux colonnes en plein écran, à vérifier dans la documentation Expo v57 au lot 3.
- **Modifications réalisées** :
  - ce rapport ;
  - le commit `b5102590` : D-672, confirmation des deux hypothèses de navigation, avec citation de Hermann.
- **À vérifier sur appareil réel** : rien à ce stade, faute de code.
- **Tests** : aucun test applicable (plan et documentation).

## Performance / ressources

- Lectures ciblées, sans agent délégué.
- Durée et coût : NON VÉRIFIABLE.

## Fichiers modifiés, commit, état Git

- **Fichiers** :
  - ce rapport ;
  - le registre (D-672) ;
  - le rapport de vérification de D-672.
- **Commit et état Git** : voir le message de livraison.
