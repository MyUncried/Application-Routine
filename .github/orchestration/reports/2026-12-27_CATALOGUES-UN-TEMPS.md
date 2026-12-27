# 2026-12-27 — CATALOGUES-UN-TEMPS

## Objectif

Constat de Hermann du 27/12/2026, après une vidéo iPhone : « Le contenu des écrans du catalogue des séances et des mouvements ne s'affichent pas en une fois, je pensais que c'était réglé. »

Dans le catalogue des Mouvements, à chaque bascule Liste ↔ Grille, les cartes s'affichaient d'abord avec leur photo et leur nom. La pastille de catégorie et la ligne des zones n'arrivaient qu'entre 0,5 et 0,8 s plus tard.

L'objectif est d'appliquer la règle permanente `.claude/rules/affichage-en-un-temps.md` aux catalogues des Mouvements et des Séances, puis de faire un contrôle rapide des Programmes.

## Branche et commit de départ

- Branche : `fix/catalogues-un-temps`, worktree `C:\Dev\KODJO-UNTEMPS2`.
- Base : `origin/integration/fortime-programmes-20261211` @ `d187c6f39`.
- Rien n'est fusionné ni poussé.

## Périmètre demandé / traité

| Écran | Demandé | Traité | Cause | Correctif |
|---|---|---|---|---|
| Catalogue des Mouvements : premier affichage, retour sur l'onglet, bascule Liste ↔ Grille | oui | oui | Voir « Cause du défaut des Mouvements » ci-dessous | Voir « Correctif des Mouvements » ci-dessous |
| Catalogue des Séances | oui | oui | Les données des cartes sont lues en une seule fois depuis le lot 1 : nom, format, spécialités, zones, matériel et catégories. Les **miniatures** des photos, elles, n'étaient chargées qu'après l'affichage : à froid, on voyait des places réservées grises, puis les photos | Les cartes du premier écran (10, comme `INITIAL_CARDS`) attendent leurs miniatures avec `useMediaPreviewsReady`, le hook partagé du lot 1. Ensuite la liste reste affichée. Au retour depuis un autre segment, l'état est gardé par l'écran et les miniatures sont en mémoire : la liste est complète dès le premier rendu |
| Programmes | coup d'œil | oui (même défaut évident) | Le carrousel repartait d'un état vide à chaque montage (changement de segment, bascule Liste \| Carrousel) : les cartes affichaient « — » à la place de la prochaine séance et `0 / 0 séances`, puis étaient complétées. La silhouette du Profil était lue après le premier rendu, dans le carrousel comme dans la liste : la photo par défaut était donc remplacée ensuite | Voir « Correctif des Programmes » ci-dessous |

### Cause du défaut des Mouvements

- La bascule enregistre la vue dans le Profil (`setPreference("movementCatalogueGridEnabled")`). C'est une écriture en base, qui périme toutes les lectures gardées (`ReadUntilWrite`) : entrées, catégories et zones.
- La vue montée ensuite (liste ou grille) repartait donc d'un état vide.
- Elle montrait ses cartes dès les entrées lues, avec des catégories et des zones vides, puis les complétait quand ces référentiels arrivaient.
- Une écriture faite ailleurs avant l'arrivée sur le segment produisait le même effet (séance modifiée, par exemple).

### Correctif des Mouvements

1. La liste et la grille ne déclarent leurs entrées « prêtes » qu'une fois les catégories et les zones connues (`useShownMovementCatalogue`, `useMovementLabelsState`).
2. L'écran du Catalogue lit déjà lui-même les entrées, les catégories et les zones. Il les transmet à la vue montée (`known`), qui s'en sert comme état initial quand la mémoire est périmée (règle 4). Cela n'ajoute aucune lecture.
3. La vue relit ensuite comme avant, et remplace les données en une fois.

### Correctif des Programmes

- Données du carrousel gardées par objet programme (`WeakMap`, invalidées par la relecture de la liste après une écriture).
- Cartes affichées une fois les détails et la silhouette connus.
- Silhouette prise dans le Profil en mémoire (`cachedProfile`) dès le premier rendu, sinon attendue.
- La liste des Programmes attend aussi la silhouette.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - contenus, libellés, ordre des cartes, gestes, fondus et durées ;
  - roue de chargement et fondu d'apparition de la liste des Mouvements à froid ;
  - relecture au retour au premier plan et à chaque jeton, avec l'affichage gardé pendant la relecture ;
  - badge « New » et défilement vers la fiche créée ;
  - comportement des listes de sélection et des Bibliothèques, qui ne reçoivent pas `known` (elles attendent maintenant aussi catégories et zones avant d'afficher leurs cartes) ;
  - les hooks `useBodyZonesReferential`, `useCategoriesReferential`, `useMovementLabels` et `useProfileSilhouette` gardent leur interface et leur valeur.
- **CHANGE** : uniquement le moment du premier affichage du contenu (attente commune, ou données déjà lues par l'écran).
- **FORBIDDEN** (respecté) :
  - aucun nouveau texte ni composant visible ;
  - aucune durée d'animation modifiée ;
  - aucune primitive remplacée ;
  - aucun fichier de l'autre agent touché : `CatalogueDimensionFilters.tsx`, `catalogueDimensionMenus.ts`, `AnchoredPanel`, `TabsOverlayHost` et `Fade.tsx` sont intacts ;
  - aucune écriture dans l'intégration.

## Analyse historique

- `32e1ff8d3` a introduit la bascule liste / grille, avec la mémorisation de la vue dans le Profil (écriture en base à chaque bascule).
- `6873b0d77` (PERF-CATALOGUES) a introduit `ReadUntilWrite`, des lectures gardées jusqu'à la prochaine écriture. Depuis, toute bascule périme les lectures gardées des Mouvements.
- `0e8586408` (PERF-MOUVEMENTS-AFFICHAGE-IMMEDIAT) a ajouté `fromMemory` (`peek`) aux entrées, catégories et zones. Ce n'était valable que sans écriture depuis, et les cartes n'attendaient pas les référentiels.
- **Attribution démontrée** par le test rouge : ce défaut est la combinaison de l'écriture de la bascule (`32e1ff8d3`) et de l'absence d'attente des référentiels. Il n'a pas été introduit par le lot 1 (`2e7828c56`), qui ne couvrait pas les Mouvements.
- `4a9ca4022` (PERF-PROGRAMMES) a introduit `useCarouselDetails`, avec un état vide à chaque montage. Le défaut du carrousel vient de là ; il a été détecté par ce contrôle.
- Miniatures des Séances : défaut présent depuis le cache des miniatures (`93a0e7e52`, cité par le lot 1). Le lot 1 n'avait traité que la Composition et le Résumé du format.

## Classe et documentation

- **Classe A — Conformité** : le code rejoint la règle déjà écrite `.claude/rules/affichage-en-un-temps.md` (règles 4 et 5). La citation de Hermann et la date figurent dans les commentaires de code.
- Documents touchés : aucun (A). Aucun patch du registre n'est nécessaire.

## Tests

Nouveaux tests `expectDisplayedInOneStep`, rouges sur la base puis verts. Pour chaque preuve rouge, les fichiers d'écran de la base ont été remis le temps du test (`git show HEAD:`), puis les fichiers de la branche ont été restaurés.

| Test | Base | Branche | Message rouge sur la base |
|---|---|---|---|
| `src/features/sessions/__tests__/CatalogueScreen.mouvementsUnTemps.test.tsx` (4 cas : après écriture, à chaud avec 3 bascules Liste ↔ Grille, retour sur l'onglet, à froid liste et grille) | 3 rouges, 1 vert (retour sur l'onglet) | 4/4 PASS | « premier rendu non vide incomplet (rendu 2 : « Fentes avant », « Pont fessier ») — absents : testID movement-grid-category-fentes, …, /Hanches et bassin/ » ; « cache chaud : 1 rendu(s) vide(s) avant le contenu » |
| `src/features/sessions/__tests__/CatalogueScreen.seancesUnTemps.test.tsx` (à froid, miniature retenue ; à chaud, puis retour Mouvements → Séances) | froid rouge, chaud vert | 2/2 PASS | « premier rendu non vide incomplet … — absents : testID session-card-s1-photo-0, testID session-card-s2-photo-0 » et « marqueur interdit affiché … : testID /^session-card-s\d-photo-0-fallback$/ » |
| `src/features/programs/__tests__/ProgramActiveCarousel.affichageEnUnTemps.test.tsx` (à froid, puis remonté) | rouge | 1/1 PASS | « premier rendu non vide incomplet (rendu 1 : … « Prochaine séance », « — », …) — absents : « Mobilité genou » » |

### Suites existantes (`--maxWorkers=2`)

- `CatalogueScreen*`, `MovementCatalogue*`, `SessionCatalogue*`, `useSessionCatalogue`, `programActiveCarousel.d721`, `ProgramScreens`, `ProgramNew.d704`, `ProgramCreationAbandon`, `CatalogueLifecycle` : 34 suites, 451 tests réussis et 2 échecs. Ces deux échecs étaient déjà présents sur la base : `ProgramCreationAbandon.integration` et `CatalogueLifecycle.e7`.
- Consommateurs indirects (`MovementSelection*`, `SelectedMovementCard*`, `PersonalLibrar*`, `FormatModelScreen*`, `FreeExercise*`, `calendarAffichageImmediat`, `CalendarWeekScreen.integration`) : 23 suites, 274 tests réussis et 1 échec, déjà présent sur la base (D-714 « recette 3 »).

### Vérifications statiques

- `npx tsc --noEmit -p .` : propre.
- ESLint sur les 11 fichiers modifiés et les 3 nouveaux tests : aucune remarque.
- `rc.js` (React Compiler) : mêmes fonctions compilées qu'avant, plus les nouveaux hooks (compilés). Les KO sont inchangés et déjà présents : `ProgramCatalogue` @198 et `ProgramNewScreen` (règle ESLint désactivée).
- Fins de ligne : CRLF partout, aucun `\r\r\n`.

## Budget de requêtes

- **Mouvements** : aucune lecture ajoutée. La vue montée relit comme avant ; les données transmises par l'écran viennent de ses lectures existantes.
- **Séances** : aucune requête SQL. Les miniatures passent par le même cache que les vignettes, sans chargement en double.
- **Programmes** : moins de lectures. Un carrousel remonté sans écriture depuis ne relit plus ses données.

## Hypothèses non démontrées

- Sur iPhone, l'écriture de la vue dans le Profil se termine avant la bascule suivante. C'est le cas observé dans la vidéo et reproduit par le test.
- Le correctif couvre aussi le cas où l'écriture est encore en cours au moment de la bascule.

## À clarifier

- **Miniatures du catalogue des Mouvements à froid** : non traité, car absent de la vidéo, où les photos sont là d'emblée. Les miniatures sont préchargées à chaque lecture du catalogue, y compris à l'ouverture du Catalogue sur les Séances. Au tout premier passage après le lancement, une carte peut encore montrer sa place réservée grise avant sa photo. Si Hermann le constate, il faudra le même traitement que pour les Séances.
- **Délai à froid** : la liste des Séances attend les miniatures de son premier écran, et les vues des Mouvements attendent catégories et zones. Le contenu apparaît en une fois, un peu plus tard que la première partie d'avant. C'est voulu par la règle.

## Vérifications restant à faire sur iPhone

- Catalogue des Mouvements : basculer plusieurs fois Liste ↔ Grille. Chaque vue doit apparaître complète d'un coup : photo, nom, pastille de catégorie et zones.
- Aller sur les Séances, modifier une séance, puis revenir sur les Mouvements : la liste doit apparaître complète.
- Catalogue des Séances juste après le lancement de l'application : les cartes doivent apparaître avec leurs photos, sans carrés gris.
- Programmes : passer de Séances à Programmes (carrousel), puis basculer Liste | Carrousel. Les cartes doivent apparaître complètes : prochaine séance, séances réalisées et photo du format.

## Fichiers modifiés

- `src/features/activities/useBodyZonesReferential.ts`, `useCategoriesReferential.ts`, `movementCatalogueLabels.ts`
- `src/features/activities/MovementCatalogueList.tsx`, `MovementCatalogueGrid.tsx`
- `src/features/sessions/CatalogueScreen.tsx`, `SessionCatalogueList.tsx`, `SessionCatalogueCard.tsx`
- `src/features/programs/ProgramActiveCarousel.tsx`, `ProgramCatalogue.tsx`, `ProgramNewScreen.tsx`
- Nouveaux tests :
  - `src/features/sessions/__tests__/CatalogueScreen.mouvementsUnTemps.test.tsx`
  - `src/features/sessions/__tests__/CatalogueScreen.seancesUnTemps.test.tsx`
  - `src/features/programs/__tests__/ProgramActiveCarousel.affichageEnUnTemps.test.tsx`
- Ce rapport

## Commit final et état Git

Commit unique sur `fix/catalogues-un-temps`. Son hash est communiqué dans le compte rendu de livraison. L'arbre est propre après le commit. Rien n'est poussé ni fusionné.
