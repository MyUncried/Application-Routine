# 2026-12-27 — AFFICHAGE-EN-UN-TEMPS-LOT1

## Objectif

Lot 1 des corrections de la règle permanente « Affichage en un temps » (`.claude/rules/affichage-en-un-temps.md`). Demande de Hermann du 27/12/2026 : « Tu peux lancer l'inventaire ». Chaque écran s'affiche une seule fois, dans son état final : complet dès le premier rendu si les données sont en mémoire, sinon rien jusqu'à ce que tout soit prêt.

## Branche et commit de départ

- Branche : `fix/affichage-en-un-temps-lot1` (worktree `C:\Dev\KODJO-UNTEMPS1`).
- Base : `origin/integration/fortime-programmes-20261211` @ `7681e0945`.
- Rien n'est fusionné ni poussé.

## Périmètre demandé / traité

| # | Écran | Traité | Cause | Correctif |
|---|---|---|---|---|
| 0 | Cache synchrone du Profil (levier commun) | oui | `getProfile()` relisait SQLite à chaque montage, et aucun écran ne pouvait lire le Profil pendant son premier rendu | `ProfileService` : `ReadUntilWrite<Profile>` (une lecture partagée par version d'écriture, invalidée par toute écriture, une seule valeur gardée) et `cachedProfile()` / `cachedProfileOf(service)` |
| 1 | Fiche mouvement | oui | Le contenu s'affichait avant les référentiels (Matériel, Zones, Catégories, silhouette du Profil) : l'en-tête et la ligne Matériel arrivaient ensuite. À la réouverture, rien n'était gardé, d'où un rendu vide | Référentiels avec valeur initiale synchrone (`cachedEquipment`, `cachedBodyZones`, `cachedCategories`, Profil) ; le contenu, le crayon et « Valider » attendent ensemble le chargement de la fiche et de tous les référentiels ; l'ouverture est gardée en mémoire (8 fiches, clé = version d'écriture + id) et la fiche rouverte s'affiche directement dans son mode et avec son matériel |
| 2 | Catalogue, onglet Séances | oui | Pas de mémoire de la liste lue : à chaque remontage, la roue réapparaissait puis la liste | `useSessionCatalogue` garde l'état lu par la version d'écriture (WeakMap par service) ; sans écriture depuis, la liste est affichée dès le premier rendu. Même fichier, même cause : `CatalogueScreen` lit aussi la vue Grille/Liste dans le Profil en mémoire |
| 3 | Composition | oui | Cartes affichées avec des places réservées grises (`MediaPreview` sans miniature prête), puis les images. Zones, Catégories et niveaux arrivaient aussi l'un après l'autre (invisibles, D-582 : lus par VoiceOver seulement) | Nouveau hook partagé `useMediaPreviewsReady` (même cache que `MediaPreview`) ; les cartes attendent leurs miniatures, puis restent affichées (verrou). Zones, Catégories et niveaux sont pris en mémoire dès le premier rendu, sans retenir l'écran (les attendre cassait 20 tests existants à rendu synchrone, pour un contenu non visible). Les valeurs du Profil (`SessionDraftProvider`, `useMovementExerciseIntake`) sont lues dès le premier rendu |
| 4 | Résumé du format / fenêtre des formats | oui | Lignes de mouvements sans photo (entrées du Catalogue non lues, d'où `photoEmpty`), puis places réservées grises, puis les images. Valeurs du Profil posées après coup | Entrées du Catalogue lues en mémoire (`cachedEntries`) ; contenu (`format-content-fade`) affiché quand les entrées, les valeurs du Profil et les miniatures sont prêtes, puis verrouillé. La bande de contexte reste permanente |
| 5 | Profil, onglet Compte | oui | Identité, section Compte puis Bibliothèques arrivaient l'une après l'autre (trois lectures indépendantes) | L'écran lit le lien de compte et les Bibliothèques (mêmes lectures) en même temps que le Profil et affiche tout ensemble. Les sections reçoivent ces données (`initialLink`, `initial`). Mémoire par version d'écriture : un remontage sans écriture affiche tout dès le premier rendu |

### Écrans qui profitent du cache du Profil

- **Branchés dans ce lot** : fiche mouvement (silhouette), Catalogue (vue Grille/Liste), Résumé du format (valeurs par défaut), `SessionDraftProvider`, `useMovementExerciseIntake` et Modifier le profil (identité).
- **Profit possible, non branché** (hors lot) : FreeExerciseScreen, ExerciseScreen, SessionGuidanceSheet, ExecutionScreen, ProgramNewScreen, ProfileScreen et `app/profile-sound`. Leur `getProfile()` profite déjà du partage de la lecture, mais leur premier rendu ne lit pas encore `cachedProfile()`.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** (vérifié par les suites existantes) :
  - contenus, libellés, gestes, navigation et fondus ;
  - rendu et comportement des cartes, fiches, sections et bandes de contexte ;
  - relecture des Bibliothèques à chaque retour au premier plan (sauf au premier passage, déjà lu) ;
  - relecture silencieuse de l'administration appairée ;
  - `lastRead` du catalogue (planification).
- **CHANGE** : le moment du premier affichage uniquement (attente commune, mémoire par version d'écriture).
- **FORBIDDEN** (respecté) :
  - aucun nouveau texte ni composant visible ;
  - aucune durée d'animation modifiée ;
  - aucune primitive remplacée ;
  - aucun fichier de l'intégration touché.

## Analyse historique

- `6873b0d77` (PERF-CATALOGUES) a introduit `ReadUntilWrite` et `writeVersion` ; `0e8586408` les a étendus au Catalogue des mouvements. Ce lot réutilise ce mécanisme.
- `93a0e7e52` a introduit le cache mémoire des miniatures de photos. Il explique pourquoi, sur la base, la Composition à chaud était déjà en un temps (test chaud vert sur la base), alors qu'à froid elle passait par les carrés gris.
- `0d3dcb741` (D-724) a introduit `displayMemory` (calendrier), réutilisé ici pour la fiche mouvement et l'onglet Compte.
- `199878d83` a introduit la règle « affichage en un temps » et l'outil `expectDisplayedInOneStep`, utilisé par tous les tests de ce lot.
- Les sections Compte (`ef1402095`, `cdba9a3f8`) et Bibliothèques (`a31c2e9fb`) ont été écrites avec chacune sa propre lecture asynchrone : c'est l'origine de l'arrivée successive des sections dans l'onglet Compte (défaut d'introduction ; détecté par l'inventaire du 27/12). Attribution démontrée par le test rouge.

## Classe et documentation

- **Classe A — Conformité** : le code rejoint la règle déjà écrite `.claude/rules/affichage-en-un-temps.md`. Elle est citée dans chaque commentaire de code, avec la parole de Hermann et la date.
- Documents touchés : aucun (A). Aucun patch du registre n'est nécessaire.

## Tests

Nouveaux tests `expectDisplayedInOneStep`, à froid et à chaud, rouges sur la base puis verts :

| Test | Base | Branche | Message rouge sur la base |
|---|---|---|---|
| `src/features/activities/__tests__/MovementScreen.affichageEnUnTemps.test.tsx` | 2 rouges | 2/2 PASS | froid : « premier rendu non vide incomplet (rendu 2 : « Niveau », « Cardio », « Cuisses », …) — absents : « Tapis / Sol » » ; chaud : « cache chaud : 1 rendu(s) vide(s) avant le contenu » |
| `src/features/sessions/__tests__/CatalogueScreen.affichageEnUnTemps.test.tsx` | froid vert, chaud rouge | 2/2 PASS | chaud : « cache chaud : 2 rendu(s) vide(s) avant le contenu » |
| `src/features/sessions/__tests__/CompositionScreen.affichageEnUnTemps.test.tsx` | froid rouge, chaud vert | 2/2 PASS | froid : « premier rendu non vide incomplet (rendu 1 : « Liste », « Déroulé », …, « Fentes », …) — absents : testID composition-exercise-media-image » et « marqueur interdit affiché … : testID composition-exercise-media-placeholder » |
| `src/features/sessions/__tests__/FormatModelScreen.affichageEnUnTemps.test.tsx` | 2 rouges | 2/2 PASS | chaud : « premier rendu non vide incomplet (rendu 1 : « Paramètres d’exécution », …) — absents : « Mvt movement-m1 », « Mvt movement-m2 », testID /-photo-image$/ » ; froid : « rendu suivant incomplet … absents : testID /-photo-image$/ » et « marqueur interdit affiché … : testID /-photo-fallback$/ » |
| `src/features/preferences/__tests__/ProfileEditScreen.affichageEnUnTemps.test.tsx` | 2 rouges | 2/2 PASS | froid : « premier rendu non vide incomplet (rendu 2 : « Mes bibliothèques », …) — absents : testID account-section, « Ada Lovelace », « Mes gainages » » ; chaud : « cache chaud : 1 rendu(s) vide(s) avant le contenu » |

Pour chaque preuve rouge, le fichier d'écran de la base (`git show HEAD:`) a été remis le temps du test, puis le fichier de la branche a été restauré.

Suites existantes et vérifications statiques :

- Suites qui couvrent directement les fichiers touchés (`--maxWorkers=2`) :
  - 51 suites (MovementScreen, CatalogueScreen, FormatModelScreen, FormatsWindow, Composition (intégrations et r7), SessionDraftProvider, ProfileEditScreen, ProfileService, comptes, Bibliothèques, référentiels, MediaPreview, photoThumbnails, useSessionCatalogue) : 50 PASS, 1 FAIL déjà présent sur la base (`CatalogueLifecycle.e7.integration` « Dupliquer, Archiver … Supprimer confirmé » : `catalogue-filter-action-clear` introuvable ; même échec avec les fichiers de la base) ;
  - `CompositionScreen.test.tsx` et `CompositionScreen.affichageEnUnTemps.test.tsx` : PASS ;
  - `ExecutionParametersSheet.test.tsx` : 1 FAIL déjà présent sur la base (PRE4-3.8/AC7, texte agrandi ; même échec avec les fichiers de la base) ;
  - consommateurs des hooks modifiés (MovementCatalogueGrid/List ×7, ExerciseSheet) : 8/8 PASS (79 tests).
- `npx tsc --noEmit -p .` : propre.
- ESLint sur les fichiers modifiés : 12 erreurs et les mêmes avertissements que les versions de base des mêmes fichiers (`react-hooks/refs` et `set-state-in-effect` dans CompositionScreen et FormatModelScreen) ; aucune erreur ni aucun avertissement ajoutés ; les nouveaux tests sont sans remarque.
- `rc.js` (React Compiler) sur les 19 fichiers modifiés, comparé à l'intégration :
  - aucun KO nouveau ;
  - fonctions compilées : MediaPreview 3 (contre 2), useCategoriesReferential 2 (contre 1), useMovementLevelPositions 2 (contre 1) et useEquipmentReferential 2 (contre 1) ; le reste est identique.
- Fins de ligne : CRLF partout, aucun `\r\r\n`.

## Budget de requêtes

- **Profil** : une lecture par version d'écriture, au lieu d'une par appel (baisse).
- **Référentiels** (Catégories, Zones, Matériel) : partagés par version d'écriture (baisse).
- **Fiche mouvement** : identique à froid ; aucune relecture à la réouverture sans écriture (baisse).
- **Catalogue Séances** : identique ; la relecture au premier plan est conservée.
- **Composition et Format** : aucune requête SQL en plus. Les miniatures sont chargées par le même cache que `MediaPreview` ; elles sont lancées plus tôt, sans chargement en double.
- **Onglet Compte** : à froid, mêmes lectures (`getLink` et les 3 lectures des Bibliothèques, désormais faites par l'écran ; le premier passage au premier plan ne les refait pas). Au remontage sans écriture : aucune (baisse).

## Hypothèses non démontrées

- Les écritures du registre des Bibliothèques et du lien de compte passent par `ExpoDatabase`, donc changent la version d'écriture. C'est déduit de `writeVersion` : seul `ExpoDatabase` note les écritures, et le registre est ouvert sur une `Database`. Ce n'est pas tracé sur iPhone. Si ce n'était pas le cas, un remontage de l'onglet Compte après une installation montrerait l'ancienne liste jusqu'au prochain retour au premier plan.

## Points tranchés

- **Titre pendant le chargement de la Composition** (modification d'une séance) : l'en-tête montre « Modifier une séance » dès l'attente, au lieu de « Composer une séance ». Le coordinateur l'a jugé conforme à la règle, puisqu'il n'y a plus d'état provisoire : le titre est conservé. Le code reste annoté « [« Composer une séance » pendant le chargement, puis « Modifier une séance » — remplacé.] ».

## À clarifier

- **VoiceOver, Composition** : à froid, le suffixe de niveau du nom accessible d'une carte peut encore arriver après l'affichage, car il n'est pas visible (D-582) et n'est donc pas attendu. Dès que les référentiels sont en mémoire, il est présent dès le premier rendu.
- **Délai** : un écran à froid attend désormais aussi ses miniatures (Composition, Format) ou toutes ses sections (Compte). Sur iPhone, l'attente totale est inchangée, mais le contenu apparaît une seule fois, un peu plus tard que la première partie d'avant.

## Inventaire — lignes traitées

| Ligne d'inventaire | État |
|---|---|
| Fiche mouvement — mode et matériel en deux temps | corrigée (lot 1) |
| Catalogue, Séances — roue à chaque retour | corrigée (lot 1), ainsi que la vue Grille/Liste du Catalogue (même fichier, même cause) |
| Composition — cartes incomplètes / carrés gris | corrigée (lot 1) |
| Résumé du format / fenêtre des formats — images en retard | corrigée (lot 1) |
| Profil, Compte — sections successives | corrigée (lot 1) |
| Écrans lisant le Profil sans cache synchrone (FreeExercise, Exercise, SessionGuidanceSheet, Execution, ProgramNew, ProfileScreen, profile-sound) | reste à traiter (lots suivants) |

## Vérifications restant à faire sur iPhone

- Ouvrir une fiche mouvement avec du matériel, depuis le Catalogue puis en modification : elle apparaît d'un coup, dans son mode et avec son matériel.
- Changer d'onglet puis revenir aux Séances : la liste est là, sans roue.
- Composition, Résumé du format et Profil > Compte : vérifier l'affichage d'un seul coup.

## Fichiers modifiés

- `jest.setup.js`
- `src/features/account/AccountSection.tsx`
- `src/features/activities/ActivityDefinitionService.ts`, `MediaPreview.tsx`, `MovementScreen.tsx`, `photoThumbnails.ts`, `useCategoriesReferential.ts`, `useMovementLevelPositions.ts`
- `src/features/catalogue/ProfileLibrariesSection.tsx`, `useLibraryServices.ts`
- `src/features/preferences/ProfileEditScreen.tsx`, `ProfileService.ts`
- `src/features/reference-data/ReferentialService.ts`, `useEquipmentReferential.ts`
- `src/features/sessions/CatalogueScreen.tsx`, `CompositionScreen.tsx`, `FormatModelScreen.tsx`, `SessionDraftProvider.tsx`, `useMovementExerciseIntake.tsx`, `useSessionCatalogue.ts`
- Nouveaux tests :
  - `src/features/activities/__tests__/MovementScreen.affichageEnUnTemps.test.tsx`
  - `src/features/sessions/__tests__/CatalogueScreen.affichageEnUnTemps.test.tsx`
  - `src/features/sessions/__tests__/CompositionScreen.affichageEnUnTemps.test.tsx`
  - `src/features/sessions/__tests__/FormatModelScreen.affichageEnUnTemps.test.tsx`
  - `src/features/preferences/__tests__/ProfileEditScreen.affichageEnUnTemps.test.tsx`
- Ce rapport

## Fusion de l'intégration (d719b6909)

- Fusion `--no-ff` de `origin/integration/fortime-programmes-20261211` (d719b6909), sans rebase. Elle apporte les spécialités des mouvements personnels (`SpecialtyPickerModal`) et la limite à trois spécialités (`ExerciseSheet`). Voir les rapports `2026-12-27_SPECIALITES-MOUVEMENTS-PERSONNELS.md` et `2026-12-27_SPECIALITES-LIMITE-COMPOSITION.md`.
- Conflit dans `MovementScreen.tsx` (imports, références de feuille) : les deux apports sont gardés, c'est-à-dire la feuille des spécialités et l'attente commune `isShown`.
- Spécialités et attente commune : les spécialités saisies arrivent avec le mouvement (`movement.specialtyIds`, lu par `SqliteMovementRepository`). Leurs libellés viennent d'un référentiel statique (`specialtyLabel`). Elles sont donc prêtes au même rendu que le contenu, le crayon et « Valider ».
- Cache des 8 fiches : la clé contient la version d'écriture. Toute écriture SQLite, y compris celle des spécialités, la change, donc une fiche gardée n'est plus reprise après une écriture.
- `ExerciseSheet` n'est pas modifié par ce lot. Son attente de lecture (matériel et spécialités du mouvement) reste la sienne. `useEquipmentReferential` garde la même interface ; seule sa valeur initiale est désormais prise en mémoire.
- Vérifications après fusion : tsc propre ; ESLint sans remarque nouvelle sur `MovementScreen.tsx` ; rc.js identique à l'intégration ; suites relancées : 51 suites passent sur 51 (933 tests réussis, 8 ignorés) : les 5 tests un-temps, `MovementScreen*`, `ExerciseSheet*`, `migration080`, `SpecialtyPickerModal*` et `CompositionScreen*`, avec `--maxWorkers=2`.

## Commit final et état Git

Commit unique sur `fix/affichage-en-un-temps-lot1` (hash communiqué dans le compte rendu de livraison). Arbre propre après le commit. Rien n'est poussé ni fusionné.
