# 2026-12-09 — Cahier de recette du 09/12 (KO) et autres remarques

## Mission

- **Objectif** : demande de Hermann du 09/12/2026 : « Regarder les résultats des tests du cahier de recette et les corrections à appliquer dans Autres remarques. »
- **Branche** : `feat/distance-lot-1-socle-exercice-libre` (PR #468).
- **Commit de départ** : `b9ddd432b`.

## Périmètre

KO du cahier (artifact `65974203-…`, collection `results`) :

- `d578-commentaire` ;
- `d577-reglage` ;
- `r0812-echec-affiche` et `r0812-echec-identiques` ;
- `d630-chronologie`.

« Autres remarques » (`constats`) :

- a) le contenu saute à la fermeture du clavier ;
- b) clavier de l'incrément du Death by ;
- c) clavier non synchronisé avec le glissement du contenu, et contenu caché par le clavier, dans la Composition ;
- j) note de performance.

## Traité

| Point | Correction | Classe | Commit |
|---|---|---|---|
| d578 — « Au delà de 200 caratères il faut bloquer la saisie. » | Champ commentaire limité à 200 caractères (`maxLength`). | B — ch13 annoté (deux formulations remplacées) | `f71af643b` |
| d577 — « Si l'option est activée au niveau de la séance, alors il faut afficher l'écran. » | L'interrupteur du paramétrage de la séance force l'écran de démarrage pour cette séance, même si le réglage du Profil est désactivé. Désactivé, il masque l'écran de cette séance. Nouveau champ `forced` dans `kodjo-start-screen.json` (lecture tolérante). | B — registre D-612 annoté | `f71af643b` |
| r0812-echec (×2) — « la valeur A l'échec n'est pas affichée dans le champ de valeur tout de suite » | Cause : `cellEntryEmpty` exclut le pavé décimal ; en mode Distance, la case restait vide au lieu d'afficher « à l'échec ». Le libellé s'affiche désormais pour toute saisie vide. Les tests du 08/12 ne couvraient que les modes Durée et Répétitions. | A — règle du 08/12 | `f944d2cbc` |
| d630 — six points | « tour » au lieu de « passage » pour un circuit (le cycle garde « passage ») ; titres Circuit et Cycle sans retrait, sur les traits ; lignes d'un même exercice à 8 au lieu de 16 ; pause collée à sa série, traits continus ; durée en Inter 15 (Semi Bold, ou Regular sur les lignes grises). | B — DSF § 8 sur `docs/planification-grille-creneaux` : patch **préparé, non appliqué** (`2026-12-09_CAHIER-0912-docs-deroule.patch`, `git apply --check` OK) | `5a194884c` |
| a et c — clavier de la Composition | Réserve du clavier et défilement vers le champ portés par la position réelle du clavier (`useAnimatedKeyboard`, fil UI, image par image), comme la feuille des paramètres (27/11). Réserve proportionnelle à l'avancement du clavier, à la montée comme à la descente. Défilement demandé pendant la montée porté par la course restante du clavier : exercice libre déplié, formats dépliés, renommage d'un circuit, durées. | D — rendu ; aucune règle | (ce commit) |

### Historique pour a (règle du 06/10)

- Le correctif du 08/12 (`d5f3148c9`) retirait déjà la réserve pendant la descente du clavier, mais par une minuterie JS.
- La même remarque revient mot pour mot le 09/12.
- Cause **plausible**, non démontrée : le fil JS est occupé pendant la fermeture du clavier (rendus de la Composition, constat j). L'animation JS saute alors des images.
- Second défaut, **démontré par lecture du code** : à l'ouverture, le défilement vers la case partait après `keyboardWillShow` avec l'animation par défaut du ScrollView. Pour les formats dépliés, il se faisait en deux temps : alignement, puis réalignement après la durée du clavier + 120 ms.

## Non traité

- **b) Death by, bouton ±** :
  - la règle écrite reste contraire : Formats, complément du 5 novembre §13, « Le Death by conserve un incrément positif, au minimum +1 » ;
  - registre des paramètres : `DEATH_BY_INCREMENT` min 1 ;
  - exécution : `deathByScopeOf` ramène toute valeur ≤ 0 à 1 ;
  - question à Hermann : une cible qui descend au fil des minutes s'arrête-t-elle à 1 répétition (comme l'AMRAP), et la séance continue-t-elle alors jusqu'à l'échec ?
- **b) Death by, centrage de l'incrément** :
  - la case du tableau est centrée depuis le 08/12 (`alignRight` retiré) et la remarque revient ;
  - cause non trouvée dans le code ; une capture est demandée à Hermann.
- **j) performance** : « à noter », aucune correction demandée ; non traité.
- **Dupliquer un Format (KO)** : en attente de la vidéo annoncée par Hermann.

## Tests

- `endSession.d578` : 17/17.
- `beforeSession.d577`, `arretCompteARebours`, `SessionGuidance*` : 40/40, dont 1 nouveau test (affichage forcé par la séance).
- `src/features/activities` : 1072/1072, dont 2 nouveaux tests Distance « à l'échec ». Ils échouent sans le correctif (vérifié).
- Chronologie (`chronologyPresentation*`, `CompositionScreen.chronology`) : 12/12, dont 2 nouveaux tests (liens SAME / ATTACHED, hauteurs).
- `CompositionScreen.circuitActions0411` : 10/10.
  - Nouveau test de `keyboardReserveHeight`.
  - Le simulacre de Reanimated ne garde pas les valeurs partagées d'un rendu à l'autre : la retenue de la réserve pendant la descente ne se teste pas sous Jest.
- Suite `src/features/sessions` : voir « Résultat de la suite » ci-dessous.
- `tsc --noEmit` : OK.
- Lint de `CompositionScreen.tsx` : 5 erreurs « refs during render », contre 8 au commit de départ ; toutes antérieures.

## À vérifier sur iPhone

- d578 : saisir plus de 200 caractères ; la saisie s'arrête à 200.
- d577 :
  - Profil › écran de démarrage désactivé ;
  - paramétrage de la séance › interrupteur activé ;
  - lancer la séance : l'écran s'affiche.
- r0812 : en Distance, séries variables puis identiques ; « À l'échec » affiche « à l'échec » dans la case, clavier ouvert.
- d630 : dans le Déroulé, vérifier les six points.
- a et c :
  - Composition : exercice libre déplié et formats dépliés ;
  - tous les champs au clavier ;
  - contrôler que le contenu monte et descend avec le clavier, sans saut, et que la case saisie reste visible.

## Fichiers modifiés

- `src/features/execution/EndSessionScreen.tsx`
- `src/features/execution/startScreenStore.ts`
- `src/features/execution/ExecutionScreen.tsx`
- `src/features/activities/KeyboardField.tsx`
- `src/features/sessions/CompositionChronology.tsx`
- `src/features/sessions/chronologyPresentation.ts`
- `src/features/sessions/CompositionScreen.tsx`
- `src/shared/i18n/resources/fr.ts`
- `src/shared/i18n/resources/enScreensComposition.ts`
- Tests :
  - `endSession.d578` ;
  - `beforeSession.d577` ;
  - `ExecutionParametersSheet.distance` ;
  - `chronologyPresentation.d630` ;
  - `chronologyPresentation.formatDansCircuit0712` ;
  - `CompositionScreen.circuitActions0411`.
- Documentation :
  - ch13 (contrats d'écran) ;
  - ch07 (D-612) ;
  - patch du DSF Déroulé.

## Résultat de la suite

`src/features/sessions` : 2142 réussis, 40 ignorés, 18 échecs. 17 échecs sont antérieurs : mêmes fichiers et même nombre qu'au commit `a95233ca9`. Ces fichiers sont `CatalogueLifecycle.e7`, `CompositionScreen.r7`, `CompositionScreen.test`, `ExerciseRecovery`, `ExerciseScreen`, `compositionDeletion`, `compositionRail` et `movementPhaseDurations.a2b`. Le 18ᵉ est `recette1`, instable (minuterie réelle) : 11/11 en relance isolée.

## Commit final et état Git

Code et rapport dans le commit qui suit `5a194884c` (hash donné dans le compte rendu). Poussé sur `origin/feat/distance-lot-1-socle-exercice-libre`.

## Complément — même jour : Dupliquer un Format, tiroir des mouvements d'un format

Vidéos de Hermann : `ScreenRecording_12-09-2026_12-54-16` (Dupliquer) et `ScreenRecording_12-09-2026_13-35-25` (tiroir).

### Dupliquer un Format

- **Constat** : la copie passe aussitôt en saisie de son nom (règle PRE-9 du 04/11, inchangée), mais elle était affichée avec l'en-tête de Circuit d'origine (« AMRAP (C) · 1 bloc · Séries groupées ») à la place de la carte de format, jusqu'à la fermeture du clavier.
- **Cause démontrée** : la Composition remplaçait la carte de format par l'en-tête de Circuit pendant tout renommage (`!isRenaming`). Le bouton Renommer d'une carte de format avait le même défaut.
- **Correction** : la carte de format porte elle-même le champ du nom (`RenameField`, celui de l'en-tête de Circuit, exporté). Classe D : rendu seul.

### Tiroir des paramètres d'un mouvement de format

- **Constat** : la fermeture glisse ; l'ouverture est instantanée (aucune image intermédiaire entre 0,5 et 0,6 s).
- **Historique** :
  - ce déploiement était déjà KO le 08/12 (« pas d'effet tiroir, juste une apparition très rapide ») ;
  - le correctif du même jour (`386a310da`, zone d'abord vue fermée, hauteur tenue hors du flux) n'a jamais été confirmé sur iPhone ;
  - aucun changement d'aujourd'hui ne touche ce tiroir ;
  - attribution : défaut **non corrigé depuis le 08/12** (plausible), pas une régression d'aujourd'hui (aucune modification de ce chemin).
- **Correction** : ouverture dans le flux (`flowOpening`), le mécanisme des paramètres avancés validé sur iPhone le 09/12 (`a74192ecd`). Classe D.

### Tests

- `CompositionScreen.circuitActions0411` : 10/10. Le test Dupliquer exige désormais la carte de format avec son champ de nom, sans en-tête de Circuit ; il échoue sans le correctif.
- `src/features/sessions` : 2143 réussis, 40 ignorés, 17 échecs, tous antérieurs (mêmes fichiers qu'au commit `a95233ca9`).
- Le tiroir n'a pas de test d'animation (Jest ne joue pas Reanimated) : à juger sur iPhone.

### À vérifier sur iPhone

- Dupliquer un format : la copie reste une carte de format, nom en saisie dans la carte.
- Renommer un format : même affichage.
- Format déplié, toucher un mouvement : ses paramètres s'ouvrent en tiroir, lentement.

## Complément — même jour : Death by, incrément négatif (arbitrage A)

Réponse de Hermann : « 1. A. » — la cible ne descend pas sous 1 (répétition ou seconde) ; la séance continue jusqu'à l'échec. Centrage de l'incrément : « C'est peut-être que je n'ai simplement pas vérifié lors du test » — rien à corriger, à revérifier.

### Modifications (classe B, D-667)

- « ± » de la barre du clavier sur l'incrément du Death by : tableau du format (case de chaque mouvement, ou réponse commune à un mouvement) et feuille des paramètres.
- Registre : incrément Death by signé, jamais nul (`nonZero`) ; 0 reste refusé.
- Exécution (`plan.ts`) : incrément négatif conservé (avant : ramené à 1). Cible du rang et limite de l'intervalle : plancher à 1 (`deathByRankValue`, `deathByRankTarget`). Conversion du format et illustration du déroulé : idem.
- Documentation : ch07 D-667 ajoutée ; ch09 (modèle de données) et ch10 (FMT-33 ×2, « Death by — cible du 5 novembre ») annotés.

### Tests

- Nouveaux : `deathBy.pre11` (cible 4, 3, 2, 1, 1, 1 ; limite 30, 20, 10, 1), `formats.c1` (−2 admis, 0 refusé), `FormatModelScreen.tableauUnique` (« ± » à deux puis à un mouvement ; absent sur Départ).
- `src/domain`, `src/features/activities`, `src/features/sessions` : 5919 réussis, 43 ignorés, 18 échecs. Les 17 échecs antérieurs restent ; `CompositionScreen.recette1` échoue de façon intermittente (relancé seul : 11/11), sans lien avec ce changement.

### À vérifier sur iPhone

- Death by : « ± » sur l'incrément (tableau et feuille), séance avec incrément négatif jusqu'à 1 puis jusqu'à l'échec.
