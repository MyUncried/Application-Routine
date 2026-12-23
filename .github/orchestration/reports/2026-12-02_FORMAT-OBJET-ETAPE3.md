# Lot « Format objet » — étape 3 (moteur d'exécution) — 02/12/2026

## Identifiant et objectif

Étape 3 du plan `2026-12-02_FORMAT-OBJET-PLAN.md` (validé, réponses Q1 à Q8), selon D-618 à D-626 (registre ch. 07, avec la précision « Réponse B » de D-626) : le moteur joue la structure à Formats (Format autonome, dans un cycle, dans un circuit groupé) ; buy-in et buy-out joués une fois (D-626 (1)) ; For time et Death by rejoués à chaque passage, un résultat par passage (D-619) ; récupération du circuit entre les passes (Q8) ; listes d'intervalles EMOM jouées ; instantané d'exécution écrit en v2 et reprise d'un v1 inchangée (Q6).

Ce rapport remplace le rapport d'état « non commencée » du même nom (commit `96a77f4f8`), dont le découpage a été suivi.

## Branche et commit de départ

`feat/format-objet` @ `96a77f4f8` (worktree `C:\Dev\KODJO-R29`, arbre propre), après l'étape 2 (`933596cf7`) et la « Réponse B » (`b3af3d5d3`).

## Périmètre demandé

Moteur (`plan.ts`, `planExpansion.ts`, pilotes For time / EMOM / AMRAP / Death by), instantané v2, reprise v1 (Q6), tests de déroulé avant / après migration (cas construits et 13 séances migrées de la base de Hermann), tsc et Jest, documentation (classe A, ch. 12), ce rapport. Hors périmètre : écrans (étape 4), Figma, mouvement « Repos » (étape 5).

## Périmètre réellement traité

Tout le périmètre demandé, découpé comme prévu (temps 1 à 6), livré en un commit de code (les temps partagent `plan.ts` et ne compilent pas séparément) puis un commit de validité, documentation et rapport. Le refus `ENGINE_UPDATE_REQUIRED` est levé côté moteur et côté validité ; il **reste** dans les opérations de composition (déplacement, suppression, duplication, garde de retrait), qui reposent sur les opérations de l'ancien modèle et sur le dépôt, qui abaisse les séances pour les écrans : leur levée relève de l'étape 4 (voir « Non traité »).

## Point à démontrer avant code (Q8) — démontré

Hypothèse du rapport d'état : jouer la récupération du circuit entre les passes et celle du dernier exercice après le circuit ne change aucun déroulé migré. Règle retenue (D-620 « la récupération du circuit sépare les passages », D-625 (5)) : **entre deux passes, la récupération du circuit remplace celle qui suit le dernier membre ; après la dernière passe, celle du dernier exercice est jouée comme avant**. La migration posant `recoverySeconds` = Récupération du dernier exercice, le déroulé est identique :

- démontré sur les cas construits (circuit groupé et alterné d'exercices libres ; exercices formatés autonomes AMRAP, For time, EMOM, Death by dans un circuit groupé × 3 ; AMRAP à blocs) ;
- démontré sur la base de Hermann : 31 séances (dont les 13 migrées), **déroulés identiques**, aucun repos ajouté ni perdu.

Cas limite non rencontré (ni dans les constructeurs ni dans la base de Hermann) : un circuit groupé dont le dernier membre est un For time ou un AMRAP autonome avec une Récupération positive. Aujourd'hui cette Récupération n'est jamais jouée (For time : repos retirés, recette du 17/11 ; AMRAP : jouée dans la boucle) ; après migration, la récupération du circuit (= cette valeur) serait jouée entre les passes. Voir « À CLARIFIER ».

## Constats et choix

1. **Développement v2** (`src/domain/sessions/composedExpansion.ts`) : les fonctions de D.1 sont extraites telles quelles de `expandStructure` (`createExpander`, `finishExpansion`), sans changement de règle ; chaque Format est joué, à chacun de ses passages, comme sa forme abaissée (`lowerFormat` : exercice formaté autonome, ou circuit porteur de même identité). L'ancien chemin produit exactement les mêmes étapes (toutes les suites existantes vertes).
2. **Format dans un circuit groupé** (D-620, D-619) : étapes sous `…/passage:<circuit>#<tour>/…`, contexte `pass` ⇒ une portée et un résultat par passage ; For time : échelle complète à chaque passage ; Death by : chaque passage repart du départ, son échec ne clôt que sa portée (le circuit continue) ; AMRAP : une Durée par passage, compteurs « tour k / N » du circuit (comme les anciens blocs).
3. **D-626 (1)** : buy-in au premier passage, buy-out au dernier, en circuit groupé et en cycle ; ils restent dans la portée du Format (chrono du For time, temps du premier passage de l'AMRAP). Effet sur une séance migrée : un AMRAP à blocs avec buy-in **placé dans un cycle** joue son buy-in à la seule première répétition (avant : à chaque répétition) — décision D-626, testée ; aucune séance de Hermann n'est concernée.
4. **EMOM** : `EmomWindowSpec.ms` et `emomWindowMsOf` (pilote, projection) — intervalles par tour (« dans chaque intervalle »), par série et par mouvement (« À la suite », listes des membres) ; au-delà de la liste, l'intervalle de base. Chemin v2 seulement : un instantané v1 garde l'intervalle unique (Q6). Base de Hermann : aucune liste, aucune durée changée.
5. **Instantané** : `createExecutionSnapshot` écrit la v2 au lancement (conversion de la séance relue par le dépôt) ; exception conservatrice : séance non convertie par la migration (`legacyConversionBlocks`) ou en défaut de forme → v1, jouée comme avant. `ExecutionService.prepare` compile la v2 ; `start` l'enregistre (`snapshot_version` 2) ; `load` et `findRecovery` relisent l'instantané tel qu'écrit (`parseExecutionSnapshot`).
6. **Écrans** : aucun fichier d'écran modifié. `PreparedExecution.snapshot` reste l'instantané dans la structure actuelle (aperçu, empreinte, nombre d'exercices) ; `plan.circuits`, `LeafSpec.context`, la forme des portées et les clés lues par la projection (`/circuit:<id>#…`, `#buy-in`, `#buy-out`) sont conservés ; la durée de fenêtre EMOM affichée vient de la projection (fenêtre en cours). L'Agenda relit une v2 abaissée (`readSessionSnapshot`).
7. **Validité** : `composedConfigurationValidity` contrôle un Format sans équivalent dans l'ancien modèle sur le registre de ses formes abaissées (`composedEngineRegistry`) au lieu de le refuser ; `launchabilityOf` accepte un v2 (forme exacte quand l'ancien modèle la représente, Points d'arrêt compris).

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE (inchangé, vérifié) | CHANGE (modifié) | FORBIDDEN (non touché) |
|---|---|---|
| Chemin v1 du moteur (`expandStructure` : mêmes étapes ; compilation v1 : même plan) — suites existantes vertes, Q6 testé | `planExpansion.ts` : fonctions extraites (`createExpander`, `finishExpansion`), `PlanContext.pass`, `playBuyIn` | Écrans et composants (`src/features/**` hors `ExecutionService.ts` et tests, `src/components/**`) : aucun diff |
| Pilotes For time, AMRAP, Death by (aucun diff) ; règles de D.1 | `plan.ts` : dispatch v1 / v2, lançabilité v2, portée par passage, buy-in AMRAP, listes EMOM | Figma, primitives natives |
| Contrats lus par les écrans : `prepared.snapshot`, `plan.circuits`, `LeafContext`, clés de projection | `policies/emom.ts`, `projection.ts` : durée de la fenêtre en cours (`emomWindowMsOf`) | Migration 046, dépôt, données de recette, copie de la base de Hermann (lue en copie temporaire seulement) |
| `readSessionSnapshot` (Agenda), `upgradeSnapshot`, conversion de l'étape 2 | `sessionSnapshot.ts` (`createExecutionSnapshot`, `parseExecutionSnapshot`), `ExecutionService.ts`, `formatObjectRules.ts` (validité), `formatObjectConversion.ts` (export de `lowerFormat`) | push, rebase, reset, fusion, `git stash` |

Preuve « écrans intacts » : `git diff 96a77f4f8 --stat -- src/features src/components` ne liste que `src/features/execution/ExecutionService.ts` et des tests.

## Preuves et tests

- `src/domain/execution/__tests__/formatObject.step3.test.ts` (70 tests) :
  - déroulés identiques avant / après migration pour 17 sorties des constructeurs (AMRAP 1 mouvement, N blocs avec et sans buy-in, 1 bloc avec / sans repos ; For time 1 mouvement, tour par tour ; EMOM 1 mouvement, chaque intervalle, ancien « à la suite », ancien « en alternance » ; Death by 1 mouvement, chaque intervalle, alterné, à la suite ; Tabata ; Superset), seules, dans un cycle × 2, et exercices formatés autonomes dans un circuit groupé × 3 ; circuits standards groupé et alterné (Q8) ;
  - For time « à la suite » ancien (chipper avec limite) : un seul For time d'un tour, séries totalisées, déroulé de la séance migrée ;
  - Format dans un circuit groupé : For time × 2 (portée par passage, buy-in au 1er, buy-out au dernier, récupération du circuit entre les passes, aucune après) ; For time dans un cycle × 3 ; AMRAP × 3 (buy-in au 1er passage, blocs 1/3 à 3/3) ; Death by × 2 (deux portées, mêmes incréments, le circuit continue) ; EMOM × 2 ; passages sans repos jamais fusionnés ;
  - listes EMOM (par tour, liste courte, par mouvement en « À la suite ») ; Q6 : listes ignorées en v1 ;
  - Q6 : chaque instantané v1 enregistré se compile par l'ancien chemin (plan identique) ; For time « à la suite » repris sans totalisation ; instantané v2 relu et recompilé à l'identique ;
  - D-626 (1) sur une séance migrée : AMRAP à blocs avec buy-in dans un cycle.
- `src/features/execution/__tests__/ExecutionService.formatObject.test.ts` (2 tests, SQLite réelle) : lancement → `snapshot_version` 2, reprise identique ; exécution enregistrée avec un instantané v1 → reprise exactement sur son plan d'origine.
- `src/infrastructure/database/__tests__/formatObject.step3.realCopy.test.ts` (ignoré sans `KODJO_DB_COPY`) : lancé sur la copie de la base de Hermann (`kodjo-export-20261202-083539.db`, recopiée dans un dossier temporaire, original jamais ouvert en écriture) — **31 séances, toutes lançables avant et après, toutes écrites en v2, déroulés identiques** (dont les 13 migrées).
- `src/domain/sessions/__tests__/formatObject.step1.test.ts` : le cas « Format à plusieurs mouvements dans un circuit groupé » est désormais **valide** (texte d'origine conservé en commentaire daté).

## Résultats

- `npx tsc --noEmit` : **0 erreur**.
- Suites ciblées (`src/domain/execution`, `src/domain/sessions`, `src/features/execution`) : vertes ; `formatObject.step3` 70/70 ; service 2/2 ; copie réelle : PASS.
- Jest complet (`--maxWorkers=2`) : voir « Complément — Jest complet » en fin de rapport.

## Hypothèses non démontrées

- Comportement à l'écran d'un Format dans un circuit groupé (compteurs, bandeaux) : aucune séance ne peut en contenir avant l'étape 4 (composition et dépôt refusent encore cette disposition) ; testé au niveau du plan seulement.

## Modifications réalisées

Voir « Constats et choix » et le tableau PRESERVE / CHANGE / FORBIDDEN. Documentation : ch. 12, section « Format objet — moteur sur la structure à Formats » (classe A : le code rejoint D-618 à D-626, Q6, Q8 ; aucune règle nouvelle).

## Éléments non corrigés ou hors périmètre

- **Opérations de composition** (`formatObjectLayout.ts` : déplacer un Format à plusieurs mouvements dans un circuit groupé, supprimer / dupliquer dans une telle disposition ; `composedMemberRemovalBlock`) et **dépôt** (lecture abaissée pour les écrans) : refus `ENGINE_UPDATE_REQUIRED` conservé — ils reposent sur les opérations de l'ancien modèle ; levée avec l'étape 4.
- **Durée prévue** d'une structure sans équivalent dans l'ancien modèle (`computeComposedStructureDuration`) : `null` (étape 4).
- **Instantané depuis le dépôt** : l'instantané v2 est converti de la séance abaissée ; tant que les écrans ne modifient ni la récupération du circuit ni n'écrivent de Format sans équivalent, c'est la même structure que celle du dépôt. Étape 4 : le construire depuis la structure à Formats du dépôt (consigné au ch. 12).
- Écrans (étape 4), mouvement « Repos » (étape 5).

## Vérifications restant à effectuer sur appareil réel (iPhone de recette)

Installer les étapes 2 + 3 ensemble, puis :

1. Premier démarrage : sauvegarde `kodjo.db.bak-v45-…` créée, séances listées et ouvertes comme avant (étape 2).
2. Lancer et jouer jusqu'au bout une séance de chaque format migré : AMRAP (« AMRAP », « AMRAP Bhujangasana 1’ »), For time (« For time », « For time Burpee Demi-Squat »), EMOM (« EMOM Burpee », « EMOM new »), Death by (« Death by »), Tabata — même déroulé qu'avant (étapes, chronos, repos, bips, compteurs série / tour).
3. Un circuit standard répété (« Test circuit cycle », « Renforcement ») : repos entre les tours et après le circuit identiques à avant.
4. Reprise après fermeture forcée de l'application au milieu d'une séance lancée après la mise à jour : reprise à l'étape interrompue.
5. (Si possible) une séance commencée **avant** l'installation, l'application fermée en cours, puis mise à jour et reprise : elle continue comme avant (Q6).
6. Agenda : les séances exécutées avant et après la mise à jour s'affichent.

## À CLARIFIER

1. **Circuit groupé dont le dernier membre est un For time ou un AMRAP autonome avec une Récupération positive** (absent des constructeurs et de la base de Hermann) : la Récupération de ce membre n'est jamais jouée aujourd'hui ; la migration la reprend comme récupération du circuit, qui sera jouée entre les passes (D-620). Comportement livré : la règle (récupération du circuit jouée entre les passes). Alternative possible : à la migration, récupération du circuit = 0 dans ce cas. Aucune séance concernée aujourd'hui ; décision utile avant l'étape 4.
2. **Interprétation technique (non une règle)** : pour un buy-in ou un buy-out dans un cycle, « premier » et « dernier passage » s'entendent sur l'ensemble de la séance (première et dernière répétition du cycle, premier et dernier tour d'un circuit groupé dans ce cycle).

## Installation conjointe étapes 2 + 3 sur l'iPhone de recette

Oui, sans dégrader les écrans actuels, sous réserve des vérifications ci-dessus : les écrans reçoivent la même forme qu'à l'étape 2 (aucun fichier d'écran modifié) ; le moteur joue, pour les 31 séances de la copie de Hermann, des déroulés identiques à ceux d'avant. Différence connue et décidée : un For time « à la suite » nouvellement enregistré se relit et se joue en For time d'un tour (D-626 (4), déjà signalé à l'étape 2). L'étape 3 lève la recommandation de l'étape 2 « ne pas installer l'étape 2 seule ».

## Fichiers modifiés

Créés : `src/domain/sessions/composedExpansion.ts`, `src/domain/execution/testing/deroule.ts`, `src/domain/execution/__tests__/formatObject.step3.test.ts`, `src/features/execution/__tests__/ExecutionService.formatObject.test.ts`, `src/infrastructure/database/__tests__/formatObject.step3.realCopy.test.ts`.
Modifiés : `src/domain/sessions/planExpansion.ts`, `src/domain/execution/plan.ts`, `src/domain/execution/policies/emom.ts`, `src/domain/execution/projection.ts`, `src/domain/sessions/sessionSnapshot.ts`, `src/domain/sessions/formatObjectConversion.ts`, `src/domain/sessions/formatObjectRules.ts`, `src/features/execution/ExecutionService.ts`, `src/domain/sessions/__tests__/formatObject.step1.test.ts`, `docs/Specifications-fonctionnelles/12 – Architecture technique.md`, ce rapport.

## Commit final et état Git

Commits sur `feat/format-objet` (non poussés) : `4e313d2d9` (moteur, instantané v2, tests), puis le commit de validité, documentation et rapport (hash : compte rendu de livraison, `git log -1`). État Git attendu : arbre propre.

## Complément — Jest complet

- Jest complet (`npx jest --maxWorkers=2`, après le commit `4e313d2d9`) : 537 suites (530 vertes, 5 en échec, 2 ignorées) ; **7 375 tests : 7 334 verts, 7 en échec, 34 ignorés**.
- Les 7 échecs : les 6 échecs connus (ExerciseScreen ×3 MFN, PRE-8 E.7 `CatalogueLifecycle.e7`, PRE4-1.1/AC25 jetons, CompositionScreen T01-S10) **plus** `CompositionScreen.recette1` « toucher d'une carte « Paramètres à compléter » — ancien modèle » (attente de fermeture animée de la feuille d'exécution, `waitFor` 3 s). **Préexistant** : il échoue à l'identique au commit de départ `96a77f4f8` (vérifié dans un worktree temporaire, retiré ensuite) ; aucun lien avec le moteur (écran de composition, aucun fichier touché). Son propre commentaire le signale instable (minuterie du module natif simulé).
- Après la levée du refus de validité (commit de ce rapport) : `tsc` 0 erreur ; suites `src/domain/execution`, `src/domain/sessions`, `src/features/execution` : 95 suites, 1 403 tests verts ; copie réelle : PASS (31 séances, déroulés identiques).
