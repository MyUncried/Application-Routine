# Lot « Format objet » — plan (en attente d'accord, aucun code) — 02/12/2026

## Identifiant et objectif

Demande de Hermann (02/12/2026) : faire du Format un objet de la composition, conteneur de 1 à n mouvements, distinct du circuit, pour les quatre formats (D-618 à D-624). Migrer les séances existantes sans perte. Rebrancher la logique D-622 sur ce conteneur. Ce document est le plan. Hermann a demandé un accord explicite avant tout code.

## Branche et commit de départ

- Recette : `recette/agenda-axe-20261124` @ `d9df7a9b8`. Plan rédigé sur `fix/recette-39-format-entree-sortie`, worktree `C:\Dev\KODJO-R29`.
- Sources normatives lues sur `origin/main` (absentes de la recette) :
  - registre ch. 07, D-618 à D-624 (l. 3512-3522) ;
  - Formats d'entraînement §0, §6 et §13 (commits `08c698189`, `67266911e`, `7d9f8441f`).
- Le lot impose d'intégrer ces trois commits de documentation de main dans la branche du lot (merge de `origin/main`).

## État actuel (relevé du code, lecture seule)

### Trois formes représentent aujourd'hui un « format »

1. **Exercice autonome formaté** : `activities.format_key/format_settings`, hors circuit ou dans un circuit standard.
2. **Circuit porteur** : `tours.format_key/format_settings`, avec membres de même clé.
   - `nature` TOURS = « dans chaque intervalle » ou « à la suite » ; SERIES = « en alternance ».
   - Rôles buy-in / tour / buy-out dans `format_settings.circuitRole` du membre.
3. **Circuit standard** marqué `origin_model`, dont chaque exercice porte le format (cas hybride) :
   - EMOM « à la suite » et « en alternance » ;
   - Death by « à la suite ».

`originModel` n'est lu ni par le moteur ni par le calcul ; seulement par l'affichage, la réédition et l'écran de démarrage.

### Stockage

- Lignes SQLite normalisées : `sessions`, `cycles`, `tours`, `activities`.
- Base en version 45. Migrations manuelles dans `migrateDatabase.ts`, une transaction exclusive, tests par migration. Prochain numéro : **046**.

### Instantanés et historique

- `executions.snapshot_json` fige toute la structure, `SESSION_SNAPSHOT_VERSION = 1`.
- Il est relu sans contrôle de version :
  - par l'Agenda (`projectSnapshotForCatalogue`), pour toute séance exécutée ;
  - par la reprise d'une exécution inachevée (`compileExecutablePlan`, qui doit redonner le même plan que le point de reprise).

### Moteur

- Ses entrées sont `circuit.format`, `exercise.format` et `circuit.nature`.
- Un format à plusieurs mouvements n'est jamais dans un circuit, car les circuits ne s'imbriquent pas.
- EMOM : les listes d'intervalles (`intervalsSeconds`, `windowsSeconds`) sont ignorées à l'exécution. Seule la valeur unique est jouée.

### Mouvement « Repos »

Il n'existe ni dans le catalogue ni dans le code. L'ancien type d'activité `RECOVERY` est interdit depuis la migration 004.

## Modèle cible

### Nouvel élément de structure `FORMAT`

`StructureFormat<E> = { id, format: ElementFormat, option, members: E[] }`

- **`format`** : clé et réglages du conteneur.
  - AMRAP : `durationSeconds`, progression `incrementPerRound` (fixe = 0, ou linéaire).
  - For time : `timeCapSeconds` optionnel, `rounds`.
  - EMOM : intervalle de base, plus intervalles par tour et par mouvement.
  - Death by : intervalle, plus un incrément par mouvement.
- **`option`** :
  - `IN_SEQUENCE`, « À la suite » : chaque mouvement sur son propre intervalle ;
  - `SHARED_INTERVAL`, « Dans chaque intervalle ».
  - Les formats sans option (AMRAP, For time) gardent `option = null`, sauf réponse contraire (voir Q1).
- **`members`** : exercices du format.
  - Les réglages de membre (rôle buy-in, tour, buy-out ; incrément ; intervalle propre) restent dans `exercise.format.settings`, comme aujourd'hui.

### Placement (D-618, D-620)

| Conteneur | Contenu admis |
|---|---|
| Séance | exercices, circuits, cycles, formats |
| Cycle | exercices, circuits, formats |
| Circuit groupé (TOURS) | exercices et formats, joués en entier à chaque passage |
| Circuit alterné (SERIES) | exercices seulement ; format refusé |
| Format | exercices seulement : ni circuit, ni format, ni point d'arrêt |

- La forme 2 (circuit porteur) et la forme 3 (cas hybride) disparaissent.
- La forme 1 (exercice autonome formaté) devient un Format à un mouvement.
- `circuit.format` disparaît du modèle cible.
- `exercise.format` ne subsiste que pour les réglages de membre d'un Format.

### Paramètres variables (D-624)

- **EMOM** : intervalle de base unique par défaut ; liste par tour (et par mouvement en « À la suite »). **Le moteur sera corrigé pour jouer ces listes.**
- **For time** : plafond optionnel, déjà le cas.
- **Death by** : un incrément linéaire, le seul possible aujourd'hui.
- **AMRAP** : incrément 0 ou linéaire. La survivance de `increasingVolume` dans `formatModels.ts` sera retirée.
- **Récupération entre les passes d'un circuit** : valeur fixe. Aujourd'hui c'est la récupération du dernier membre ; je propose un champ du circuit, `recoverySeconds`.
- **Hors MVP** : variante par tour, tempo par tour, palier.

### Mouvement « Repos » (proposition, voir Q7)

- Mouvement système fourni avec l'application, ajouté par la migration : identifiant fixe, sans image, mode Durée seul, ni charge, ni côtés, ni phases.
- Chaque occurrence a sa propre durée.
- L'écran d'exécution l'affiche « Repos ».

## D-622 : ce que je garde, remplace et reprends

Le lot D-622 sur l'ancien modèle n'est pas livré. Le travail en cours, non commité, est limité aux circuits porteurs actuels et découpé en fonctions réutilisables :
- reprise des valeurs compatibles ;
- statuts « à compléter » avec champ rouge et trait ;
- sortie sans dialogue (`FORMAT_EXIT_CHOICE` retiré) ;
- incrément Death by vide ;
- suppression du conteneur vide.

| Gardé | Remplacé | Repris dans la migration |
|---|---|---|
| Fonctions de reprise des valeurs compatibles et statuts « à compléter » / rouge (`carrierMembership`, `adaptEnteringExercise` dans `layoutOperations`) | Cible « circuit porteur » remplacée par « Format » dans les opérations de déplacement (`layoutMoves`, `layoutOperations`) | Circuits porteurs, exercices autonomes formatés et circuits hybrides convertis en Formats |
| Sortie sans dialogue, retrait du conteneur vide | Toute logique `nature === "SERIES"` liée aux formats (formats refusés en circuit alterné) | Rôles buy-in / buy-out et incréments de membres conservés tels quels |
| Incrément Death by vide (« à compléter ») | Reconnaissance des circuits « À la suite » : abandonnée | — |
| Recopie orange sur les tours d'un circuit alterné, pour les exercices non formatés | — | — |

## Migration 046 (base) et lecture des anciens instantanés

### Reconnaissance, dans l'ordre, par séance

1. **Circuit porteur** (`tours.format_key` non nul) → un Format au même emplacement, membres conservés.
   - **AMRAP de N blocs** (D-619, plus de blocs) → circuit groupé de N tours contenant un AMRAP. Durée = `blockSeconds`, récupération du circuit = `restBetweenBlocksSeconds`. Avec 1 bloc et sans repos, Format seul.
   - **EMOM « dans chaque intervalle »** : nombre d'intervalles = `repeat_count`, option `SHARED_INTERVAL`.
   - **For time** : `rounds` = `repeat_count`. Pour la nature, voir Q1.
   - **Death by** : TOURS donne `SHARED_INTERVAL`. Pour SERIES, voir Q3.
2. **Circuit standard dont tous les membres portent la même clé de format, avec `origin_model` EMOM ou DEATH_BY** (cas hybride) → un Format option `IN_SEQUENCE`. Le circuit disparaît s'il ne contenait que ces membres (voir Q2 et Q4).
3. **Exercice autonome formaté restant** → Format à un mouvement, au même emplacement. Il reste dans son circuit groupé s'il y était.
4. Tabata, 30/30 et clés anciennes : exercices libres, inchangés.

### Limites de la reconnaissance

- Un circuit standard composé à la main, mêlant des exercices formatés de clés différentes, n'est pas un format hybride. Chacun de ses exercices formatés devient un Format à un mouvement dans ce circuit.
- **Circuit alterné contenant des formats** : interdit par D-620 et D-624. Proposition : ses exercices EMOM sont regroupés dans un Format EMOM `IN_SEQUENCE` à la même place (Q4). Tout autre cas reste bloquant, signalé « Paramètres à compléter » et listé par la migration.

### Écriture

- Nouvelle table `formats`, colonne `activities.format_id`, et contrôle « un seul conteneur par activité ».
- Transformation en JavaScript, figée (sans import du domaine), dans la transaction exclusive.
- Après coup : contrôle des nombres de lignes, `foreign_key_check` et réparation des orphelins (modèles : migrations 014 et 016).

### Historique

- `snapshot_json` n'est pas réécrit : l'historique reste tel qu'il a été exécuté.
- `SESSION_SNAPSHOT_VERSION` passe à 2.
- Un **adaptateur de lecture** dans le domaine (`upgradeSnapshotV1`) convertit en mémoire un instantané v1. Mêmes règles que la migration, mais code distinct, la migration restant figée.
- **Exécution inachevée au moment de la mise à jour** : le plan recompilé doit être identique au point de reprise.
  - Un test vérifie l'égalité des plans v1 et v2 sur les formats.
  - En cas d'écart, la reprise est refusée et l'exécution close « Interrompue » (Q6).

### Tests de migration

- Cas réels : une base exportée de l'iPhone (si tu me la fournis), sinon des séances reconstruites avec les modèles actuels pour chaque format et chaque option.
- Cas couverts : AMRAP à blocs avec buy-in ; For time alterné et à la suite ; EMOM dans chaque intervalle, à la suite et en alternance ; Death by dans chaque intervalle et en alternance ; exercices formatés autonomes dans un cycle et dans un circuit groupé.
- Vérifications : aucune perte de valeur ; même durée prévue ; même plan d'exécution ; Agenda rendu depuis un instantané v1.

## Fichiers touchés (estimation)

- **Domaine des séances** : `structure.ts`, `SessionDraft.ts`, `formats/*`, `formatModels.ts` (les constructeurs émettent des Formats), `formatReedit.ts`, `layoutMoves.ts`, `layoutOperations.ts`, `carrierMembership.ts`, `circuitRoles.ts`, `configurationValidity.ts`, `calculations.ts`, `planExpansion.ts`, `sessionSnapshot.ts`, `formatTimeline.ts`, `circuitMemberLimit.ts`.
- **Moteur d'exécution** : `plan.ts` (périmètres d'un Format dans un circuit et dans un cycle, intervalles EMOM par tour et par mouvement) ; `policies/emom.ts`.
- **Stockage** : `SqliteSessionRepository.ts`, `migration046.ts` et ses tests, `constants.ts`, `migrateDatabase.ts`, `SqliteExecutionRepository.ts` (adaptateur à la lecture).
- **Écrans, seulement ce que le modèle impose** :
  - `CompositionScreen.tsx`, `compositionLayout.ts`, `CircuitHeader.tsx`, `carrierPresentation.ts` : un Format s'affiche avec l'en-tête de circuit porteur existant ;
  - `FormatModelScreen.tsx`, `formatSheetContext.ts`, `sessionCatalogueProjection.ts`, `beforeSession.ts`.
  - Aucun nouvel écran, aucune refonte. La présentation Liste / Déroulé relève du lot séparé.
- **Documentation** :
  - §0.4 du document Formats à réécrire (annoncé par D-624) ;
  - D-618 : la note « aucune reprise de données (séances existantes supprimées) » est remplacée par ta demande de migration ;
  - ch. 09 (modèle de données), ch. 12 (architecture), registre (nouvelle entrée pour la migration et le mouvement Repos).

## Découpage proposé (commits successifs, tsc et Jest verts à chaque étape)

1. **Modèle et domaine** : type `FORMAT`, validation, constructeurs, opérations de déplacement avec D-622 rebranché, instantané v2 avec adaptateur.
2. **Stockage** : migration 046 et tests ; lecture et écriture du dépôt.
3. **Moteur** : Format dans un circuit groupé et dans un cycle, listes d'intervalles EMOM.
4. **Écrans** : adaptations minimales, puis recette iPhone.
5. Mouvement Repos, si Q7 est acceptée.

## Risques

- **Surface très large** : environ 40 fichiers de domaine et d'écran ; `CompositionScreen` fait 11 400 lignes.
- **Composants validés** : risque de régression. Je n'en remplace aucun ; sinon arrêt `CHANGE_REQUEST_REQUIRED`.
- **Reprise d'une exécution en cours pendant la mise à jour** (Q6).
- **Agenda** : il rend les séances exécutées depuis d'anciens instantanés, l'adaptateur doit couvrir tous les cas.
- **Correspondances ambiguës** entre anciennes options et nouvelles options (Q1 à Q4) : une erreur changerait le déroulé d'une séance migrée.
- **Moteur EMOM** : jouer les intervalles par tour change la durée réelle des séances qui ont déjà des listes (aujourd'hui ignorées à l'exécution).

## Questions à trancher avant le code

- **Q1 — For time.** Aujourd'hui, un For time à plusieurs mouvements est « En alternance » (A1 B1 A2 B2…, par défaut) ou « À la suite » (toutes les séries de A, puis de B). D-624 fait de « En alternance » une option de circuit et refuse les formats en circuit alterné. Ces deux façons de jouer le For time deviennent-elles une option du Format For time, ou le For time n'a-t-il plus que l'ordre tour par tour ?
- **Q2 — EMOM.** Aujourd'hui :
  - « À la suite » = tous les intervalles de A, puis ceux de B ;
  - « En alternance » = A, B, A, B…, un mouvement par intervalle.

  D-624 définit « À la suite » comme « chacun sur son propre intervalle ». Laquelle des deux anciennes formes est la nouvelle option « À la suite » ? Que devient l'autre ?
- **Q3 — Death by « en alternance »** (chaque mouvement sur son propre intervalle, A, B, A…) : le migrer vers l'option « À la suite » ?
- **Q4 — Circuit alterné contenant des exercices EMOM** (permis avant D-624) : le migrer vers un Format EMOM, avec l'option que tu auras retenue en Q2 ?
- **Q5 — AMRAP de N blocs** : le migrer en circuit groupé de N tours contenant un AMRAP, avec une récupération égale au repos entre blocs (D-619). D'accord ?
- **Q6 — Exécution en cours pendant la mise à jour** : reprise si le plan est identique, sinon close « Interrompue ». D'accord ?
- **Q7 — Mouvement « Repos »** : je propose un mouvement système fourni avec l'application, en Durée seule, avec une durée par occurrence. D'accord, et dans ce lot ou le suivant ?
- **Q8 — Récupération d'un circuit** : nouveau champ du circuit (`recoverySeconds`) au lieu de la récupération du dernier membre. D'accord ?

## Preuves et tests

Aucun test exécuté : plan seul, aucun fichier applicatif modifié par ce document.

## Commit final et état Git

Ce rapport est commité seul sur `fix/recette-39-format-entree-sortie`, non poussé.

## Réponses de Hermann (02/12/2026) — plan validé, avec les précisions suivantes

- **Préalable** : fusionner d'abord les commits de documentation D-618 à D-624 de `origin/main`. Ajouter une sauvegarde (ou une migration réversible), testée sur une copie des données.
- **Découpage** : 4 étapes puis la 5ᵉ, tsc et Jest verts à chaque étape. **Arrêt de validation à la fin de l'étape 2 (migration), sur la copie de données de Hermann, avant toute modification du moteur.**

### Q1 à Q8

1. **For time** : seul l'ordre tour par tour subsiste. L'ancien « à la suite » (toutes les séries de A, puis de B) est migré en **circuit groupé de Formats For time à un mouvement**, pour un déroulé identique.
2. **EMOM** : l'option « À la suite » du Format est **A, B, A, B…**, chaque mouvement sur son propre intervalle, répété par tour. C'est l'ancienne « en alternance ». L'ancien « à la suite » (tous les intervalles de A, puis de B) est migré en **circuit groupé de Formats EMOM à un mouvement**.
3. **Death by alterné** : migré vers l'option « À la suite ».
4. **Circuit alterné d'exercices EMOM** : migré vers un Format EMOM, option « À la suite ».
5. **AMRAP de N blocs** : circuit groupé de N tours contenant un AMRAP ; récupération du circuit = repos entre blocs (D-619).
6. **Séance en cours lors de la mise à jour** : elle continue sur son instantané d'exécution, copié à son lancement. Il faut vérifier qu'il se suffit à lui-même ; seulement s'il ne peut pas être relu, elle est close « Interrompue ».
   - **Cas documenté** : la migration 046 ne touche ni `executions.snapshot_json` ni `checkpoint_json`.
   - Une exécution inachevée est rechargée par `ExecutionService.load`, qui recompile le plan depuis l'instantané. L'adaptateur v1 → v2 doit donc redonner exactement les mêmes étapes que le point de reprise.
   - Test : égalité des plans compilés depuis l'instantané v1 brut et depuis l'instantané adapté, pour chaque format et chaque option.
   - Si l'instantané ne se relit pas (erreur de lecture, étapes différentes du point de reprise), l'exécution est close « Interrompue », sans perte de ses résultats enregistrés.
7. **Mouvement « Repos »** : mouvement système fourni avec l'application, en Durée seule, avec une durée par occurrence. Livré en étape 5, séparable des étapes 1 à 4.
8. **Récupération entre les passes** : réglage propre au circuit (`recoverySeconds`).
   - À la migration, il reprend la valeur de la récupération du dernier exercice.
   - La récupération de ce dernier exercice reste inchangée après le circuit, pour un déroulé migré identique. L'étape 3 (moteur) joue la récupération du circuit entre les passes et celle du dernier exercice après le circuit. Le test d'égalité du déroulé contrôle qu'aucun repos n'est ajouté ni perdu.

### Risque EMOM par tour

Demande : la liste des séances dont la durée change quand les intervalles par tour seront joués.
- L'étape 2 livre un diagnostic, lancé sur la copie des données de Hermann. Il liste chaque séance qui contient un EMOM dont `intervalsSeconds` ou `windowsSeconds` diffère de l'intervalle de base, avec la durée jouée aujourd'hui et la durée qui sera jouée.
- La liste est remise avec la validation de l'étape 2, avant l'étape 3.
