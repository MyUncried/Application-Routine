# Format objet, étape 4 — D-631 (après-midi) : circuit groupé autour de tous les formats, circuit alterné d'exercices libres — 04/12/2026

## Identifiant et objectif

Décision de Hermann du 04/12/2026 (« option complète ») : terminer l'étape 4 du lot « Format objet » selon **D-631 dans sa version de l'après-midi** (registre ch. 07, branche `docs/planification-grille-creneaux` @ `273cf6ceb`, lu sans fusion ; prompt `docs/PROMPT-CLAUDE-CODE-FORMAT-OBJET-ETAPE4-2026-12-04.md` de la même branche, qui vaut autorisation expresse pour ce seul périmètre). Plan du lot : section 0 de `docs/KODJO-Formats-entrainement-2026-11-02.md`, branche `docs/format-objet-unique` (D-620 de cette branche : matrice « Formats dans un circuit ») ; D-631 prévaut là où ils diffèrent.

Règles appliquées (D-631) :
1. Un format (AMRAP, For time, EMOM, Death by, Tabata, 30/30, HIIT, Renforcement, Progression, À l'échec, Superset) et l'exercice libre sont des objets de la séance, à un ou plusieurs mouvements.
2. « À la suite », « En alternance », « Dans l'intervalle » sont des réglages internes du format.
3. Un circuit ne contient jamais un autre circuit.
4. Circuit à séries groupées : tous les formats et l'exercice libre, sans exception ; formats mêlés admis.
5. Circuit à séries alternées : exercices libres uniquement, aucun mélange avec un format.
6. Décision d'après la nature de l'objet, jamais d'après une liste de noms. Aucune conservation des séances existantes exigée.

## Branche et commit de départ

`recette/agenda-axe-20261124` @ `ee673203f`, arbre propre. Aucune fusion, aucun rebase, aucun push.

## Périmètre demandé / traité

Demandé : modèle de données du format (type Format), validation et refus d'imbrication, présentation d'un format dans un Circuit. Traité : tout le périmètre, plus la migration 047 rendue nécessaire par l'enregistrement d'un format sans format d'exécution dans un circuit (voir « Constats »). Écran : aucun changement de présentation (la carte de format dans un Circuit existe depuis l'étape 4 du matin) ; seule la règle d'admission de l'écran (`cardEntersCircuit`) suit le domaine.

## Constats

- **Écart avec la livraison du matin** (`03c8e2e24`, `865f58d77`) : un format à plusieurs mouvements sans format d'exécution propre (Tabata, Superset, Renforcement…) était refusé dans un Circuit ; un tel format à un mouvement y entrait comme simple exercice (carte perdue) ; un exercice EMOM formaté était admis dans un circuit alterné (matrice § 6.1, D-626). D-631 de l'après-midi remplace ces trois points.
- **Enregistrement** : le modèle à Formats (instantané v2, dépôt SQLite) ne savait représenter dans un circuit que les formats à format d'exécution (table `formats`, clés AMRAP, For time, EMOM, Death by). Un Tabata dans un circuit aurait été aplati (mouvements joués une fois par tour, mode et séries internes perdus). D'où le membre `MODEL` et la migration 047.
- **Défaut de l'étape 4 du matin trouvé en testant** : une carte For time à un mouvement posée dans un circuit devenait un circuit porteur sans « repos entre les tours » → séance non lançable (`MISSING_SETTING`). Corrigé par la même règle : toute carte sans format d'exécution propre (un ou plusieurs mouvements) devient un membre `MODEL`, rejoué exactement comme sa carte.

## Modifications réalisées

- **Domaine — règle d'entrée** (`formatObjectConversion.ts` `cardIsFormatObject`, `layoutOperations.ts` `nestedFormatEntry`) : carte qui porte un format d'exécution → objet Format si sa conversion en est un (AMRAP à blocs refusé : c'est un circuit de blocs, D-619) ; carte sans format d'exécution (modèle d'origine) → toujours objet Format. `nestedFormatEntry` ne rend plus que `FORMAT` ou `null` (`EXERCISE` retiré) ; `layoutTree.ts` (`CardEntry`) et `CompositionScreen.tsx` (`cardEntersCircuit`) suivent.
- **Domaine — circuit alterné** (`nestedFormats.ts` `alternatedCircuitRefusesFormats`) : un circuit alterné posé par l'utilisateur (sans modèle d'origine ni format porté) refuse tout exercice formaté — déplacement (`FORMAT_INCOMPATIBLE`), passage en alterné et changement de compte (`blockedByFormattedMember`), validité (`INCOMPATIBLE_CIRCUIT`, `configurationValidity.ts`). Les cartes de format restaient déjà refusées en alterné (`attach`, D-620). L'alternance interne d'une carte (Superset, EMOM « En alternance ») n'est pas concernée.
- **Modèle à Formats** (`formatObject.ts`) : membre de circuit `MODEL` (`StructureModelFormat` : modèle d'origine, nom, `nature` = mode interne, `repeatCount` = séries ou tours, mouvements) ; `composedExercises`, `mapComposedStructure`, `composedViolations` (alterné refusé), `formatObjectLayout.ts` adaptés.
- **Conversion** (`formatObjectConversion.ts`) : `nestedMemberOf` rend `MODEL` pour une carte sans format d'exécution ; `lowerCircuit` la rend à l'identique (carte dans `formats`, ancre).
- **Exécution** (`composedExpansion.ts`) : `modelPass` joue la carte en entier à chaque tour du circuit, étapes rattachées au passage (`…/passage:<circuit>#<tour>/…`) ; registre du moteur : carte sortie à la suite du circuit pour les lectures par identité.
- **Base de données** : `migration047.ts` (colonne additive `tours.parent_tour_id`, cascade), `DATABASE_VERSION = 47`, `migrateDatabase.ts`, `DatabaseRows.ts` ; dépôt (`SqliteSessionRepository.ts`) : écriture d'un membre `MODEL` comme sa carte rattachée au circuit, transit de tous les circuits conservés avant toute suppression, relecture des cartes imbriquées comme membres `MODEL` (contrôles de contrat : parent existant, non imbriqué, modèle d'origine présent, aucun format porté).
- **Documentation** : D-631 (classe B) déjà écrite sur la branche docs ; ch. 12 (« Format objet — étape 4 : formats dans un circuit groupé, schéma 047 », classe D) ajouté sur cette branche.

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Calculs et résultats ; `planExpansion.ts` (non modifié) ; exécution, « Passer » / « Fait » (D-623, D-624) ; formats et leurs paramètres ; modale de sélection des mouvements ; écrans déjà développés ; alternance interne des cartes ; matrice § 6.1 pour les cartes | Modèle de données du format dans un circuit (`MODEL`, migration 047) ; validation et refus d'imbrication (D-631) ; admission d'une carte dans un Circuit (écran) | Primitive native remplacée, tests réécrits en masse, élargissement hors étape 4, fusion, rebase, reset, push, stash |

Démonstration PRESERVE : `planExpansion.ts`, calculs, écrans de format et modale : aucun diff. Exécution : suites `src/domain/execution` vertes (trois fixtures d'EMOM « En alternance » ont reçu le modèle d'origine EMOM que l'application leur donne — `buildModelElements` —, attendus inchangés).

## Preuves et tests

- `npx tsc --noEmit` : 0 erreur.
- `formatObject.step4.test.ts` : 54 tests verts — matrice d'entrée (tous les formats admis, d'après la nature de la carte) ; circuit groupé créé, enregistré, relu, exécuté autour d'AMRAP, EMOM, Death by, For time (une portée par passage), Tabata (à la suite, en alternance, à un mouvement), Superset, Renforcement, 30/30, HIIT, Progression, À l'échec, EMOM en alternance (chaque tour rejoue toutes les étapes de la carte seule) ; formats mêlés ; exercice libre ; circuit alterné accepté avec des exercices libres seuls, refusé avec chacun des onze formats (carte déposée ou circuit groupé la contenant passé en alterné) et avec un mélange libre + formaté ; circuit autour d'un circuit refusé ; glisser dans / hors d'un circuit.
- `formatObject.step4.d631.test.ts` (SQLite réelle, nouveau) : Tabata en alternance, Superset, EMOM à un mouvement dans un circuit groupé de deux tours — écrits (`parent_tour_id`), relus à l'identique, exécutables ; sortis du circuit et réenregistrés.
- Attendus remplacés, annotés et datés (texte d'origine conservé) : `formatObject.step4.test.ts`, `carrierMembership.c4.test.ts` (EMOM simple en circuit alterné), `layoutOperations.b3.test.ts`, `configurationValidity.d4.test.ts` ; type élargi dans `formatObject.step1.test.ts`.
- Migrations : version courante 46 → 47 dans les tests de migration existants (même procédé que la 046) ; colonne `parent_tour_id` ajoutée aux listes de colonnes ignorées ou attendues.
- `CompositionScreen.circuitAutourFormat0412.test.tsx` : attendu remplacé, annoté (la carte Tabata à deux mouvements est désormais proposée par Créer → Circuit).
- Jest complet : voir « Complément ».

## Hypothèses non démontrées / à vérifier sur iPhone

1. Créer → Circuit autour d'une carte Tabata (puis Superset, Renforcement à deux mouvements) : la carte est désignable, le Circuit est créé autour et la garde comme carte de format.
2. Glisser une carte Tabata dans un Circuit groupé : elle entre ; dans un Circuit alterné : elle revient à sa place.
3. Circuit groupé de 2 tours contenant un Tabata : enregistrer, rouvrir (disposition identique), lancer — le Tabata est joué en entier à chaque tour.
4. Circuit alterné d'exercices libres : déposer un EMOM à un mouvement — refusé ; Circuit groupé contenant un format : « Séries alternées » sans effet (refus silencieux, comme avant pour l'AMRAP).
5. Migration 047 sur la base de l'iPhone (au prochain chargement) : séances existantes relues sans changement.

## Éléments non corrigés ou hors périmètre

- Le refus de « Séries alternées » reste silencieux à l'écran (comportement existant pour l'AMRAP, inchangé).
- AMRAP à blocs : refusé dans un Circuit (c'est un circuit de blocs, D-619 ; un circuit ne contient jamais un autre circuit). Le questionnaire actuel ne crée plus de blocs.
- Une séance existante avec un exercice EMOM dans un circuit alterné posé à la main devient invalide (`INCOMPATIBLE_CIRCUIT`) : perte acceptée par Hermann (D-631, aucune conservation exigée).

## À CLARIFIER (Hermann)

Aucun.

## Complément — Jest complet

`npx jest --maxWorkers=3` : 565 suites exécutées sur 567 (555 vertes, 10 en échec, 2 ignorées) ; 7 617 tests (7 548 verts, 27 en échec, 42 ignorés). Un échec nouveau (`CompositionScreen.circuitAutourFormat0412`, attendu remplacé par D-631) corrigé ensuite et revérifié (7 tests verts avec `glisserFormat0412`). Les 26 restants sont les préexistants relevés dans `2026-12-04_FORMAT-OBJET-ETAPE4.md` (mêmes 9 suites : ExerciseScreen, CatalogueLifecycle E7, pre4Story11, ExerciseRecovery, CompositionScreen R-7, compositionRail, compositionDeletion, CompositionScreen T01-S10, formatsWindowRoute) ; aucun échec nouveau.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit dédié sur `recette/agenda-axe-20261124`, non poussé, aucune fusion. Hash : compte rendu de livraison.
