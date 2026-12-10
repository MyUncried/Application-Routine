# 2026-12-10 — PROGRAMME-PALIERS-PLAN — Plan d'implémentation : programmes, phases, repos, paliers

## Mission

- **Identifiant** : PROGRAMME-PALIERS-PLAN.
- **Objectif** : produire le plan d'implémentation de la conception cible des programmes (D-628 à D-635, D-668), puis s'arrêter en `PLAN_READY_FOR_REVIEW`. Aucun code avant `PLAN_APPROVED`.
- **Demande** : Hermann, 10/12/2026 (« Oui » au lancement du plan après fusion de la PR #469).
- **Branche** : `plan/programmes-phases-paliers-20261210`, créée depuis `main` = `a0ce3267` (PR #469 fusionnée).
- **Dossier de travail** : `C:\dev\kodjo-programmes-plan`, distinct du dossier de la revue Distance et du spike GPS.

## Périmètre demandé / traité

- **Demandé** : plan par lots, migrations SQLite, tests, risques, PRESERVE / CHANGE / FORBIDDEN, texte d'Issue, ambiguïtés.
- **Traité** : lecture ciblée des sources suivantes.
  - Registre : D-628 à D-635 et D-668.
  - Matrice de bornage B01 à B24.
  - Paragraphes cibles des chapitres 09, 10, 12 et 13.
  - Cartographie du code existant : modèle, migrations 031 à 045, services, écrans, rappels, tests.
  - Décisions de la PR #464 (D-650 à D-666), non fusionnée, lues pour identifier ce qui manque sur `main`.
- **Non traité** :
  - Figma n'a été ni relu en détail ni modifié ; les nœuds sont cités depuis D-633.
  - Aucun code n'a été modifié.

---

## PLAN

### TÂCHE

PROG-PPR (programmes, phases, paliers, repos). Les numéros de tranche `Txx-Sxx` seront fixés à la création de l'Issue.

### COMPRÉHENSION

**Existant**
- Un programme a :
  - une période plate (début et fin obligatoires) ;
  - un objectif ;
  - un suivi de la douleur ;
  - des routines rattachées par `routines.program_id`.
- L'appartenance d'une occurrence au programme se calcule par date (RM-275, `programMembership.ts:12`).
- Une routine rattachée peut déborder de la période (D-564, D-566, D-567). Le dialogue Garder / Supprimer / Annuler s'appuie sur `removeOutsidePeriod`, qui ajoute des exclusions.
- L'écran du programme est une feuille iOS (`ProgramSheetScreen.tsx`).
- Il n'existe aucune notion de phase, de repos ni de palier : le seul « ProgramPhase » est un statut d'affichage.
- Les occurrences ne sont pas stockées. Seules les exceptions (`routine_occurrences`) le sont.
- Les rappels sont reconstruits entièrement par `ReminderScheduler.refresh()` à chaque écriture de planification.

**Cible**
- **Réglage du programme** : périodes glissantes de N jours ou calendaires de 7 jours, et un repos périodique. Le repos a une durée en jours, une périodicité « tous les X jours » ou « toutes les N semaines », et une intégration A (intégré) ou B (inséré).
- **Phases** : facultatives et successives, la durée exprimée en nombre de périodes.
- **Bornage strict** des routines rattachées, avec des bornes liées.
- **Écran du programme en plein écran**, avec un plan en frise au jour, frise à la semaine et calendrier mensuel.
- **Paliers par routine** : une nature de franchissement unique (D-629, D-668).

**Constat bloquant pour les paliers**
- Les règles de *passage* de palier sont sur `main` (D-629, D-633, D-668).
- Le *contenu* d'un palier n'est défini que dans la PR #464, non fusionnée. Ce contenu comprend :
  - les paramètres éligibles et la notion de « Paramètres suivis » (D-666) ;
  - la priorité des valeurs et les changements de référence (D-653) ;
  - la planification qui varie d'un palier à l'autre (D-652) ;
  - les flèches ▲▼ (D-654).
- La PR #464 contredit aussi en partie la doc fusionnée :
  - D-666 : « coupées si elles débordent, déplacées » contre le bornage Ajuster / Annuler de D-635 ;
  - D-655 : « Me demander de confirmer » contre D-633, qui la supprime ;
  - D-655 : « nombre par palier » contre D-668.
- **Le lot 5 (paliers) ne peut donc pas être approuvé sans une réconciliation préalable de la PR #464 (lot 0).**

### PÉRIMÈTRE / FICHIERS IMPACTÉS

Découpage en lots livrables et testables séparément. Les lots 1 à 4 ne dépendent pas de la PR #464.

#### Lot 0 — Préalables documentaires (doc seule, avant le code concerné)

- **0a** : réconcilier la PR #464 avec `main` sur le contenu des paliers. Retenir et renuméroter ce qui reste valable de D-652, D-653, D-654 et D-666 (référentiel des paramètres éligibles), et marquer comme remplacé ce que D-633, D-635 et D-668 contredisent. Les arbitrages restent à Hermann. Ce point ne bloque que le lot 5.
- **0b** : corrections de conformité (classe A), sans nouvelle règle.
  - Chapitre 13, premier paragraphe du complément : il décrit encore la modale D-631, remplacée par la phrase de réglage (D-633).
  - Chapitres 09, 10 et 12 : des formulations « à clarifier » sont tranchées depuis par D-633 (fin de phase, ancrage du repos, changement de mode) ; les annoter.

#### Lot 1 — Modèle, migration 046, calendrier du programme (domaine pur)

- **Domaine**
  - Modifier `src/domain/programs/Program.ts` pour ajouter le réglage, les phases et le repos.
  - Créer `src/domain/programs/ProgramStructure.ts` (types, validation, compatibilité).
  - Créer `src/domain/programs/programCalendar.ts`. Il calcule :
    - les dates effectives des phases ;
    - les jours de repos selon A ou B ;
    - la fin effective du programme en B ;
    - la liste des transitions de phase ;
    - la projection des conséquences affichée dans la phrase de réglage.
- **Persistance**
  - Créer `migration046.ts`.
  - Mettre à jour `migrateDatabase.ts` et `constants.ts` (version 46).
  - Mettre à jour `SqliteProgramRepository` et le port `ProgramRepository`.
- **Occurrences**
  - Modifier `src/domain/planning/occurrences.ts` : une routine rattachée ne produit aucune occurrence future un jour de repos de son programme (D-630, D-633).
  - Le passé et les occurrences commencées restent intacts.
  - Les rappels suivent automatiquement, puisqu'ils sont calculés à partir des occurrences.

#### Lot 2 — Bornage strict des routines (D-635)

- `ProgramService.ts`, `PlanningService.ts`, `programMembership.ts`, `programWindow.ts`.
- `OutsidePeriodDialog.tsx` devient un dialogue Ajuster / Annuler, avec le nombre d'occurrences retirées.
- Nouveau dialogue « Aucune séance dans le programme » : Modifier les dates / Annuler (B21).
- `ProgramAttachSheet.tsx`.
- `PlanningScreen.tsx` : dates bornées aussi en modification depuis le Journal (B13, proposition O2).
- Bornes liées : un nouvel indicateur par borne de routine, suivi quand les bornes du programme changent (B09, B12, B19).
- Détachement (B24) : les bornes liées deviennent des dates propres.
- Recouvrements B14 à B16, B22 et B23 : regroupés dans un **lot 2b**, livrable séparément. Le seuil O3 reste à arbitrer ; la proposition est « même séance de référence, même jour ».

#### Lot 3 — Écran du programme en plein écran (D-633, D-634)

- Remplacer `ProgramSheetScreen.tsx` par un écran plein écran au gabarit de la composition. La route `app/program-sheet.tsx` devient une présentation plein écran, avec un en-tête fixe (croix et titre), un bouton « Enregistrer » en bas et un bouton « + » flottant.
- Zone de contexte : nom, puis Début / Durée / Fin. Primitives natives :
  - calendrier natif pour Début et Fin ;
  - roue native à deux colonnes `@expo/ui` pour Durée.
- Phrase de réglage : un composant « Valeur modifiable » par valeur.
- Suivi de la douleur : comportement et consentement inchangés.
- Cadre des phases :
  - état « Sans phase » ;
  - le premier ajout crée deux phases ;
  - suppression ;
  - « Terminer la phase ».
- Bouton « + » à trois choix :
  - ajouter une phase ;
  - ajouter une routine existante (flux du lot 2) ;
  - planifier une séance (flux existant `/planning?programId`).
- Cartes de phase et de routine. La section paliers de la carte de routine reste masquée ou affiche « Aucun » jusqu'au lot 5.
- Marges de défilement D-634 appliquées à cet écran. L'extension à tous les écrans est hors de ce lot.
- Fichiers : `src/features/programs/` (nouvel écran et composants), `programPresentation.ts`, `programPeriod.ts` (Durée en jours ou en semaines), i18n `fr.ts` et `en*.ts`.

#### Lot 4 — Plan du programme : frise au jour, frise à la semaine, calendrier (D-633)

- Composant sur mesure (chapitre 12, D-633), découpé en trois parties :
  - un moteur de données pur (`programPlanModel.ts`) qui produit périodes, colonnes, repos, barres de routine, marques de statut et agrégats par semaine ;
  - un rendu en trois vues ;
  - une ligne de titre : période, flèches, contrôle « Vue du plan ».
- Vue par défaut selon la durée et le démarrage du programme. La dernière vue choisie est mémorisée par programme, dans une colonne de la migration 046.
- Statuts de séance : réutiliser `occurrenceExecutionStatus` et les couleurs de l'Agenda (D-599, D-615).
- Sélection d'une phase ou d'une routine, puis affichage de la carte correspondante (lot 3).

#### Lot 5 — Paliers (bloqué tant que le lot 0a n'est pas fait)

Le contenu exact dépend de la réconciliation. Il comprendra au minimum :
- les données : paliers ordonnés par routine, nature de franchissement, valeur par palier, palier en cours, historique des passages ;
- le moteur de passage :
  - Manuel ;
  - après une durée ;
  - après N occurrences complétées ;
  - à la transition de phase, sans valeur, à chaque transition et hors reprise après un repos (D-668) ;
  - un passage qui tombe dans un repos est décalé (D-633) ;
  - le dernier palier est conservé jusqu'à la fin de la routine ;
- l'application des valeurs aux paramètres d'exécution des occurrences futures ;
- les écrans « Paramètres suivis » et la matrice « Paliers » (Figma PROG 14, 14b et planification avec paliers) ;
- la ligne « Paliers » dans la planification et la section paliers de la carte de routine ;
- le détachement : un passage « à la transition de phase » devient Manuel (D-635, B24).

### PLAN D'IMPLÉMENTATION (ordre)

1. **Lot 0b** : corrections de conformité de la doc. Peut se faire dans le premier commit du lot 1 ou dans une petite PR doc.
2. **Lot 1** :
   - types et validation ;
   - `programCalendar` piloté par des tests (exemples validés de D-631 et D-632, voir TESTS) ;
   - migration 046 et son test ;
   - exclusion des jours de repos dans `occurrences.ts`.
3. **Lot 2** : bornage, bornes liées, dialogues, puis le lot 2b (recouvrements) après arbitrage d'O3.
4. **Lot 3** : écran plein écran branché sur les lots 1 et 2.
5. **Lot 4** : plan du programme.
6. **Lot 0a, puis lot 5** : réconciliation de la PR #464, puis paliers. Ce n'est qu'à ce moment que le lot 5 fera l'objet d'un plan détaillé distinct, soumis à revue.

Chaque lot fait l'objet d'une PR vers `main` avec son rapport, son contrôle de synchronisation code / doc et une liste de vérifications sur iPhone. Les lots 3 et 4 exigent une validation visuelle par Hermann.

### MIGRATION / DONNÉES

**Migration 046** (une transaction, dans la chaîne de `migrateDatabase.ts`) :

| Table | Colonnes ou contenu | Valeurs des programmes existants |
|---|---|---|
| `programs` + | `period_mode` (`SLIDING`/`CALENDAR`), `period_days` (entier ≥ 1) | `SLIDING`, 7 |
| `programs` + | `rest_days` (null = sans repos), `rest_every`, `rest_every_unit` (`DAY`/`WEEK`), `rest_integration` (`INTEGRATED`/`INSERTED`) | null : sans repos |
| `programs` + | `plan_view` (null, `DAY`, `WEEK` ou `MONTH`) | null : vue par défaut |
| `program_phases` (nouvelle) | `id`, `program_id` (clé étrangère, suppression en cascade), `position`, `name`, `period_count`, `ended_on` (date avancée par « Terminer la phase », null sinon), `created_at`, `updated_at` | aucune ligne : « Sans phase » |
| `routines` + | `start_linked`, `end_linked` (booléens, D-635) | calculés : 1 si la borne est égale à celle du programme, sinon 0 |

- L'objectif reste stocké, sans affichage (D-633).
- Les recouvrements (choix « garder les deux », B16) arriveront dans une migration du lot 2b.
- Les paliers arriveront dans une migration du lot 5.
- Les routines rattachées qui débordent déjà aujourd'hui (héritage de D-564) ne sont pas modifiées par la migration. Voir l'ambiguïté A4.

### TESTS PRÉVUS

**Jest, domaine pur** (`programCalendar`, `occurrences`) :
- Exemple D-631 : dix semaines, une semaine de repos toutes les cinq. En A, huit semaines actives et deux de repos, pour un total de dix semaines. En B, dix semaines actives et deux de repos, pour un total de douze.
- Exemples D-632 :
  - deux phases de 14 jours avec 3 jours de repos par substitution : 28 jours ;
  - glissant avec addition : 31 jours ;
  - calendaire avec addition de 3 jours : refusé ;
  - calendaire avec addition de 7 jours : 35 jours.
- Repos à une transition de phase : en intégré, il appartient à la phase ; en inséré, il se place entre les deux phases (D-633).
- Une reprise après un repos n'est pas une transition (D-629, D-630).
- Un repos ajouté en cours de programme se compte depuis le début du programme (D-633).
- Premier ajout : deux phases, coupure au milieu arrondie à la période. Suppression jusqu'à revenir à « Sans phase ».
- « Terminer la phase » décale en bloc les phases suivantes.
- Le changement de mode est refusé dès qu'une occurrence est passée ou commencée.
- Aucune occurrence future un jour de repos. Occurrences commencées et passées inchangées.

**Jest, base de données** (`NodeSqliteDatabase.openInMemory`) :
- migration 046 depuis la version 45, avec des programmes et des routines existants : valeurs par défaut et bornes liées calculées ;
- idempotence et ordre de la chaîne de migrations.

**Jest, services** :
- scénarios B01 à B05, B08, B09, B12, B13, B17, B18, B21 et B24 (lot 2), puis B14 à B16, B22 et B23 (lot 2b) ;
- rappels reconstruits après chaque écriture du programme. Point de vigilance : `ProgramService.setRoutineProgram` ne rafraîchit pas les rappels aujourd'hui.

**Jest, écrans** :
- état vide de création ;
- phrase de réglage : valeurs par défaut et option B grisée si incompatible ;
- présence des primitives natives (calendrier, roue `@expo/ui`), sans repli personnalisé (règle REWORK06) ;
- trois vues du plan et mémorisation de la vue.

**Sur iPhone** (Jest ne remplace pas ces vérifications) :
- rendu plein écran ;
- roue et calendrier natifs ;
- défilement et marges D-634 ;
- frise et calendrier sur des programmes longs (plus de 6 semaines, cas dense) ;
- rappels réellement replanifiés après l'ajout d'un repos.

### RISQUES / EFFETS DE BORD

- **Moteur d'occurrences** : il est partagé par l'Agenda, le Journal, la Semaine et les rappels. L'exclusion des jours de repos touche tous ces écrans. Il faut des tests de non-régression sur les routines sans programme, dont la sortie doit être identique octet pour octet.
- **Rappels** : le plafond de 60 rappels sur 35 jours est inchangé. Toute écriture du programme qui modifie des occurrences doit appeler `refreshReminders`, ce que `ProgramService` ne fait pas aujourd'hui.
- **Remplacement de la feuille par un plein écran** : la baseline est gelée. Il faut préserver la confirmation de raccourcissement, l'annulation par la croix (`discardModalWork`), le consentement douleur et la suppression du programme.
- **Plan sur mesure** : risque de performance sur un programme long, en vue au jour. Prévoir une virtualisation par écran de frise.
- **Lot 5** : la dépendance à la réconciliation de la PR #464 peut retarder les paliers. Les lots 1 à 4 livrent de la valeur sans eux.
- **Branches parallèles** : le spike Distance et GPS (`spike/distance-gps-20261204`, `feat/distance-lot-1-socle-exercice-libre`) touche les paramètres d'exécution, ce qui peut entrer en conflit avec l'application des valeurs de palier au lot 5.

### PRESERVE / CHANGE / FORBIDDEN

| Élément | Statut |
|---|---|
| Catalogue des programmes (cartes, filtres, duplication, suppression, CE-PROG-01 et 03) | PRESERVE |
| Suivi de la douleur et consentement (D-577, `PainConsentSheet`) | PRESERVE |
| Génération des occurrences des routines sans programme ; rotation x/n ; exceptions ; rattrapage sur 10 jours | PRESERVE |
| Attribution historique `executions.program_id` (D-574) ; protection du passé (D-536) | PRESERVE |
| Planification d'une routine (écran, roues, répétition jours et semaines) | PRESERVE, sauf les bornes de dates (lot 2) |
| Écran du programme : feuille, mode Dates / Durée, ligne d'information | CHANGE (lot 3, D-633) |
| Dialogue hors période Garder / Supprimer / Annuler ; occurrences « Sans programme » d'une routine rattachée | CHANGE (lot 2, D-635) |
| Objectif du programme | CHANGE : stocké, plus affiché ni saisi |
| Remplacer les primitives natives (calendrier, roue) par des composants personnalisés | FORBIDDEN |
| Supprimer ou modifier des occurrences passées ou commencées, ou des exécutions | FORBIDDEN |
| Implémenter le contenu des paliers à partir de la PR #464 non réconciliée | FORBIDDEN |
| Implémenter ORC-06, ORC-10, ORC-15, les effets A/B de D-631 sur les paliers, ou trancher O1, O3, O6 sans arbitrage | FORBIDDEN |

### AMBIGUÏTÉS

| ID | Question | Proposition | Bloque |
|---|---|---|---|
| A1 | Contenu d'un palier : paramètres suivis, priorité des valeurs, planification par palier, flèches (PR #464) | Lot 0a : réconciliation de la PR #464 arbitrée par Hermann | Lot 5 |
| A2 | Repos **ponctuel** (D-630) : la phrase de réglage de D-633 ne décrit que le repos périodique, et aucun point d'entrée n'existe à l'écran | L'exclure des lots 1 à 4 ; à concevoir | Rien, si exclu |
| A3 | « Terminer la phase » en périodes glissantes, au milieu d'une période : la phase se termine-t-elle aujourd'hui, ou à la fin de la période en cours (comme la fin de semaine en calendaire) ? | Fin de la période en cours, par symétrie avec le calendaire | Lot 3 |
| A4 | Routines rattachées qui débordent déjà aujourd'hui (héritage de D-564) au moment de la migration | Rien de modifié automatiquement. Le dialogue Ajuster / Annuler est proposé à la prochaine modification de la routine ou du programme. | Lot 2 |
| A5 | Programme raccourci par le début (B10) ; aujourd'hui, seul le raccourcissement par la fin est géré | Proposition O1 : confirmation avec le nombre d'occurrences retirées, ou annulation | Lot 2 |
| A6 | Seuil de collision (O3) | Même séance de référence, même jour | Lot 2b |
| A7 | Libellés des dialogues (O6) | « Ajuster les dates » / « Annuler » | Lot 2 |
| A8 | Base de la branche de développement | Tranché : `main` à jour, qui contient la doc depuis la PR #469 | — |

### STATUT

`PLAN_READY_FOR_REVIEW`

---

## Texte proposé pour l'Issue (non créée)

> **PROG-PPR — Programmes : phases, repos, bornage, écran et plan ; paliers après réconciliation**
>
> Sources : D-628 à D-635 et D-668 (chapitre 07, `main` à `a0ce3267`) ; matrice `docs/KODJO-Programme-bornage-routines-2026-12-10.md` ; Figma PROG 13 et PROG 16 à 21.
> Lots :
> - 1. Modèle, migration 046 et calendrier ;
> - 2. Bornage strict, puis 2b. Recouvrements ;
> - 3. Écran plein écran ;
> - 4. Plan en frise et calendrier ;
> - 5. Paliers, après réconciliation de la PR #464 (lot 0a).
>
> Hors périmètre : ORC-06, ORC-10, ORC-15, effets A/B de D-631 sur les paliers, repos ponctuel (A2).
> Plan : `.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN.md`.
> Critères :
> - scénarios D-631 et D-632, et B01 à B24 applicables, couverts par des tests ;
> - aucune régression des routines sans programme ;
> - rendu validé sur iPhone par Hermann pour les lots 3 et 4.

## Constats, preuves, hypothèses

- **Preuves** :
  - lecture du registre, de la matrice de bornage et des chapitres 09, 10, 12 et 13 sur `main` (`a0ce3267`) ;
  - cartographie du code (Program, Routine, occurrences, migrations 031 à 045, ProgramService, PlanningService, ReminderScheduler, écrans) ;
  - lecture de la PR #464 (D-652 à D-655, D-666) sur `origin/docs/conception-paliers-integ-20261204`.
- **Hypothèses non démontrées** :
  - performance du plan sur un programme long ;
  - faisabilité du calendrier natif en plein écran avec Expo SDK 57. À vérifier dans la documentation v57 au lot 3.
- **Modifications réalisées** : ce rapport seulement.
- **Non corrigé / hors périmètre** :
  - lot 0b (doc), à faire avec le lot 1 ;
  - réconciliation de la PR #464.
- **À vérifier sur appareil réel** : voir « Sur iPhone » plus haut. Rien à ce stade, faute de code.
- **Tests** : aucun test applicable (plan seulement).

## Performance / ressources

- Contexte : une exploration du code déléguée à un agent en lecture seule, et des lectures documentaires ciblées.
- Durée et coût : NON VÉRIFIABLE.
- Inefficacités : aucune notable.

## Fichiers modifiés, commit, état Git

- Fichier : `.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN.md`.
- Commit : voir le message de livraison. Branche `plan/programmes-phases-paliers-20261210`, poussée sur origin.
