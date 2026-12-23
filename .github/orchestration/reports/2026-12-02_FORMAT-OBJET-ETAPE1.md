# Lot « Format objet » — étape 1 (modèle de domaine) — 02/12/2026

## Identifiant et objectif

Étape 1 du plan `2026-12-02_FORMAT-OBJET-PLAN.md` (validé par Hermann, réponses Q1 à Q8) : modèle du Format conteneur (D-618 à D-624), reconnaissance des anciennes formes, instantané v2 et adaptateur v1, opérations de domaine avec D-622 rebranché, frontière d'abaissement. Ni stockage (étape 2), ni moteur (étape 3), ni écrans (étape 4).

## Branche et commit de départ

`feat/format-objet` @ `5cc09017d` (worktree `C:\Dev\KODJO-R29`), base D-622 `40cb30282`.

## Périmètre demandé / traité

Demandé : points 1 à 6 de la mission. Traité : tous, avec les choix et limites ci-dessous. Aucun commit (consigne de l'orchestrateur) : ce rapport est à committer avec le code de l'étape.

## Modèle choisi

- `src/domain/sessions/formatObject.ts` : `StructureFormat<E> = { id, format, option, members, originModel?, name? }`, `FormatOption = "IN_SEQUENCE" | "SHARED_INTERVAL"` ; famille cible `ComposedStructure / ComposedElement / ComposedCircuit (members, recoverySeconds) / ComposedCycle`.
- Choix technique (classe D) : famille de types distincte plutôt qu'un 4ᵉ cas de `StructureElement` — une vingtaine de parcours exhaustifs (dont `CompositionScreen`, stockage, moteur) ne compileraient plus avant les étapes 2 à 4.
- `originModel` / `name` sur le Format : nom et modèle d'origine d'un circuit porteur renommable ; servent aussi de marque « issu d'un circuit » pour un abaissement exact.
- Réglages du conteneur (`FORMAT_CONTAINER_PARAMETERS`) : AMRAP `durationSeconds` ; For time `rounds`, `timeCapSeconds?`, `restBetweenRoundsSeconds?` ; EMOM `intervalSeconds`, `intervalsSeconds?` (par tour), `rounds` ; Death by `intervalSeconds`. Les incréments (AMRAP, Death by), rôles et intervalles propres restent réglages de membre (plan).
- Placement (`composedPlacementRefusal`) : tableau du plan ; Format refusé en circuit alterné (D-620), Format = exercices seulement.

## Reconnaissance `legacyToFormatStructure` (`formatObjectConversion.ts`)

Règles et limites documentées dans l'en-tête du fichier (porteurs → Format ; AMRAP N blocs → circuit groupé ×N, récupération = repos entre blocs ; For time « à la suite » → circuit groupé de For time à un mouvement ; EMOM alterné → `IN_SEQUENCE` ; EMOM / Death by « à la suite » → circuit groupé de Formats à un mouvement ; Death by alterné → `IN_SEQUENCE` ; exercice formaté autonome → Format à un mouvement ; `recoverySeconds` = récupération du dernier exercice).

## Instantané

`SESSION_SNAPSHOT_FORMAT_VERSION = 2`, `SessionSnapshotV2`, `upgradeSnapshot`, `downgradeSnapshot`, `readSessionSnapshot`. Lecteurs branchés (v1 rendu tel quel) : `ExecutionService` (reprise, recherche de reprise), `PlanningService` (Agenda). L'écriture reste en v1 jusqu'à l'étape moteur (voir rapport d'étape).

## D-622

Réutilisé tel quel par délégation aux opérations existantes sur la forme abaissée (`moveLayoutItem`, `stepLayoutItem`, `removeLayoutExercise`, `duplicateLayoutExercise`, `settleLayoutCircuitMembership`, `enterCarrier`, `leaveFormat`, `memberRemovalBlock`). Ajout : `enterFormat` (carrierMembership.ts), entrée par option / tours, EMOM « À la suite » compris ; sortie `leaveFormat` pour tout Format.

## Preuves et tests

- `npx tsc --noEmit` : OK.
- `src/domain/sessions/__tests__/formatObject.step1.test.ts` : 59 tests, tous verts (reconnaissance sur sorties réelles des constructeurs, aller-retour exact pour 18 sorties et une séance mêlée avec cycle, refus « moteur », durée identique, instantané v1→v2→v1 et plan compilé identique pour 18 cas, D-622 sur Formats, placement, rôles, suppression / duplication de Format, frontière d'enregistrement).
- Jest complet : 532 suites, 7 288 tests ; 6 échecs, tous préexistants et identiques en nombre à la référence prise avant l'étape (ExerciseScreen ×3 MFN, PRE-8 E.7, PRE4-1.1/AC25 jetons, CompositionScreen T01-S10). Aucun nouvel échec.

## Hypothèses non démontrées / À CLARIFIER

Voir le rapport de l'agent (AMRAP à blocs avec buy-in, plafond For time « à la suite », buy-in/buy-out en Format isolé, AMRAP 1 bloc avec repos par défaut, version écrite de l'instantané).

## Vérifications sur appareil réel

Aucune à ce stade : aucun écran ni comportement observable modifié (classe D ; documentation : aucune, A/D).

## Fichiers modifiés

Créés : `formatObject.ts`, `formatObjectConversion.ts`, `formatObjectLayout.ts`, `formatObjectRules.ts`, `__tests__/formatObject.step1.test.ts`. Modifiés : `carrierMembership.ts` (+`enterFormat`), `sessionSnapshot.ts` (v2, adaptateur), `features/execution/ExecutionService.ts`, `features/planning/PlanningService.ts` (lecture par `readSessionSnapshot`).

## Commit final et état Git

Non commité (consigne de l'orchestrateur) ; fichiers ci-dessus en modification / non suivis sur `feat/format-objet`.
