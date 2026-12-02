# Carte d'exercice de la Composition à deux lignes (29/11/2026) — D-582

## Identifiant et objectif

Mission de Hermann du 29/11/2026 : appliquer D-582 (registre ch. 07, branche `docs/planification-grille-creneaux`, lue sans fusion) et
`docs/DSF-CARTE-EXERCICE-DEUX-LIGNES-2026-11-29.md` (même branche). Figma : `11810:2159` (variantes `11810:2102`, `11810:2132`), board
`13453:27743` (colonne « Essai B »), écrans `8328:28605`, `8328:29270`, `10744:20108`. Carte de 72 (trois lignes) → 56 (deux lignes) ;
seul le rendu change.

## Branche et commit de départ

- Base : `fix/recette-31-lot24` @ `2e0dbef82` (recette `recette/agenda-axe-20261124` à ce commit).
- Branche : `feat/carte-exercice-deux-lignes` (worktree `C:\Dev\KODJO-R29`). Commit dédié, sans fusion.

## Sources lues

- `docs/AGENTS.md` (Expo v57) et `CLAUDE.md` : aucune API Expo nouvelle utilisée (mise en page React Native seulement).
- D-582 et DSF (via `git show origin/docs/planification-grille-creneaux:…`). Figma non ouvert : les positions sont calculées depuis la mise
  en page (D-435), aucune valeur d'écran Figma n'est reprise.

## Modifications

1. `OccurrenceCard.tsx` :
   - hauteur 56 (`OCCURRENCE_CARD_HEIGHT`) ; photo 48 × 48 à 4/4, pictogramme centré ; texte dès x 60 ;
   - ligne 1 (y 8) : nom Semi Bold 15 tronqué, rôle Buy-in / Buy-out à droite (Regular 12, gris clair) ;
   - ligne 2 (y 32) : prescription Regular 13 `#3F434F` sans gras, tons « à compléter » / « à vérifier » conservés, jamais abrégée ;
     indicateur de côté 6 pt après ; à droite, durée de récupération (Regular 12, gris clair) puis sablier 13 × 13, bas posé sur la ligne
     de base (décalage dérivé de la police), seulement avec une récupération ;
   - niveau, catégorie, zones : rendu, styles et propriétés `level`, `category`, `bodyZones` retirés (seul appelant :
     `CompositionScreen`, mis à jour). Rayon, liserés (0,75 / 0,5), fond, pictogrammes noir / gris inchangés.
2. `compositionPresentation.ts` : `formatOccurrenceCardPrescription` = `formatOccurrencePrescription` + préfixe « N × » pour les seules
   séries variables (les séries identiques le portent déjà). Règles de la prescription inchangées : une série (cible seule), séries à
   l'échec, départ et incrément (Death by, AMRAP), à compléter / à vérifier ; jamais « ≈ » ni « ≥ » ; formats `S″` / `M′SS″` / `Hh MM′`.
3. Rail et repères : l'axe vient de `OCCURRENCE_CARD_MEDIA.centerX` (centre de la photo) ; avec la photo de 48 il passe à 24 dans la
   séquence (32 avec le débord de colonne) au lieu de 32 (40). Segments, anneaux de Circuit et de Cycle, bornes, points d'arrêt et retrait
   des titres (`SEQUENCE_LABEL_INSET`) en dérivent. Aucune constante liée à 72 dans le code (import inutilisé `OCCURRENCE_CARD_HEIGHT` de
   `CompositionScreen` retiré ; les mentions restantes sont des commentaires historiques).
4. En-têtes :
   - Circuit : chevron puis nom (déjà en place depuis le 08/11) ; écart 4 → 8 ; le chevron commence au retrait de « Compte à rebours ».
   - Circuit et Cycle : retrait de droite `SEQUENCE_VALUE_TRAILING_INSET` = débord des cartes et bornes (`-CARD_OUTSET`) + marge de la
     pastille de valeur (`BOUNDARY_VALUE_TEXT_INSET`, 10, exportée de `CompositionSequence`) : la durée finit à 10 pt du bord droit de la
     séquence, comme le texte « 10″ » du Compte à rebours.
   - Cycle : « Cycle » au retrait de « Compte à rebours », sans chevron ; « N répétitions » sur « N tours » (colonnes partagées) ; anneau
     sur l'axe du rail : déjà en place, inchangés.

## PRESERVE / CHANGE / FORBIDDEN (démontrés)

- PRESERVE :
  - modèle, stockage, calculs : aucun fichier du domaine modifié ;
  - `formatOccurrencePrescription` : inchangée (nouvelle fonction à côté) ;
  - gestes, options glissées, placement, Points d'arrêt, Récupérations : aucun changement dans `CompositionScreen` hors appel de la carte
    et retrait d'imports ;
  - accessibilité : libellé `formatOccurrenceAccessibilityLabel` inchangé ;
  - bordures, pictogrammes, Circuit et Cycle (comportement).
- CHANGE : présentation de `OccurrenceCard`, constantes de hauteur et de photo, écart chevron → nom, alignement de droite des en-têtes.
- FORBIDDEN : aucune primitive native remplacée ; aucun calcul ni stockage touché.

## Accessibilité — À CLARIFIER

- Le libellé annoncé de la carte dit : type, nom (avec le suffixe de niveau « - Nn »), position, durée estimée de l'exercice, changement
  de côté et récupération. Il ne contenait déjà ni la catégorie ni les zones : rien d'annoncé n'est perdu. Il n'annonce pas la
  prescription « N × cible » (inchangé, hors périmètre) : À CLARIFIER si Hermann veut qu'elle soit lue.

## Classe documentaire

- Classe A : le code rejoint D-582 et la DSF (branche `docs/planification-grille-creneaux`, non fusionnée ici). Aucun document modifié.

## Preuves et tests

- `npx tsc --noEmit` et `npx eslint` (fichiers modifiés) : voir le message de livraison.
- Tests ajoutés : `compositionCard.d582.test.tsx` (préfixe « N × », formats, règles conservées ; chevron avant le nom à 8 ; retraits des
  en-têtes). Tests de la carte réécrits pour la nouvelle présentation : deux lignes, hauteur 56, photo 48, absence de niveau / catégorie /
  zones, rôle à droite de la ligne 1, indicateur de côté après la prescription et absent avec « Sans », récupération et sablier à droite,
  absents sans récupération, nom tronqué avant le rôle.
- Tests de la Composition liés à l'ancienne présentation mis à jour (géométrie, rail) : voir le message de livraison.
- Jest ne prouve ni le rendu, ni la position du sablier sur la ligne de base, ni l'alignement des rails sur iPhone.

## Hypothèses non démontrées

- Décalage du sablier sur la ligne de base : dérivé des métriques d'Inter (≈ 3 pt), à vérifier.
- Une seule série : la carte garde la cible seule (« 45″ ») et non « 1 × 45″ » — règle existante de la prescription, que la mission
  demande de conserver ; à confirmer.
- Les référentiels de catégories et de zones restent transmis à la rangée d'exercice (plus lus par la carte) : retrait possible, non fait
  (hors périmètre de présentation).

## Vérifications restant à faire sur iPhone

Lisibilité des deux lignes en gris ; nom long tronqué ; rôle Buy-in à droite ; sablier aligné sur le texte ; rails et aplat de Circuit
alignés sur les cartes de 56 ; chevron avant le nom du Circuit ; durées de Circuit et de Cycle alignées sur le compte à rebours ; repère du
Cycle centré sur le rail ; gestes de déplacement et de glissé.

## Commit final et état Git

Renseignés dans le message de livraison ; aucune fusion.

## Intégration à la recette (29/11/2026)

- Demande de Hermann : « Intègre-le ». Metro arrêté, puis `git merge --no-ff` de `feat/carte-exercice-deux-lignes` (7b31054fc) dans
  `recette/agenda-axe-20261124` : commit de fusion `8fe3e3e2e`, sans conflit. Pas de fusion dans `main`.
- Cahier de recette : section « Carte d'exercice à deux lignes (D-582, 29/11) », lot 29, lignes 234 à 243 (un sujet par ligne, ordre
  de l'écran Composition : carte, rail, en-têtes, gestes).
- Metro relancé sur la branche de recette.
