# 2026-12-24 — PROGRAMMES-ACTIFS-CARROUSEL

## Identifiant et objectif

Vue « Programmes actifs » en carrousel dans le catalogue des programmes (D-721 ; Figma « PROG 7g » `15825:29106` ; DSF `docs/DSF-PROGRAMMES-ACTIFS-CARROUSEL-2026-12-24.md`), ajoutée à côté de la liste existante, sans rien retirer.

## Branche et commit de départ

- Branche `feat/programmes-actifs-carrousel-20261224`, créée depuis `origin/integration/fortime-programmes-20261211` à `619b686c2`.
- Worktree `C:\Dev\KODJO-CARTE-PROG`.

## Périmètre demandé

1. Écran carrousel des programmes actifs : FlatList horizontale, cartes de 354 aux marges de 16, écart de 12, la carte suivante dépasse, pagination par points ; ligne « Actifs (N) » et pastille « Terminés (N) › » qui ouvre la liste existante filtrée sur Terminés ; ni recherche, ni filtre, ni tri.
2. Carte :
   - photo de 170 (statut, symbole de la douleur, trait de progression) ;
   - nom en 20, puis « dates · durée · Semaine N sur M » ;
   - frise pleine largeur ;
   - cadre « Tableau de bord & suivi › » ;
   - « Prochaine séance · … » puis le nom de la séance ;
   - bouton « Gérer le plan et les phases › », qui ouvre la configuration du programme.
3. Cadre « Tableau de bord & suivi » :
   - à gauche : anneau d'avancement, « N / M séances », « N % réalisé » ;
   - à droite : douleur avec pastille d'évolution et colonnes colorées ;
   - douleur non suivie : ressenti en colonnes, sans pastille ;
   - le chevron n'ouvre rien ;
   - programme non commencé : anneau vide, pas de colonnes.
4. Complément de Hermann, reçu en cours de mission, sur la bascule : contrôle segmenté à deux options « Liste | Carrousel », option sélectionnée à droite, présent dans les deux vues. Les autres règles du complément :
   - emplacement provisoire si non dessiné ;
   - ne pas remplacer, supprimer ni refactorer la vue en liste ;
   - au lancement, la liste reste la vue affichée, comme aujourd'hui.

## Périmètre réellement traité

Tout le périmètre demandé. Pendant la mission, l'autre session a dessiné la bascule dans Figma : PROG 7g `15861:29179`, et PROG 7f (commit `2f17e5b50` sur `feat/composition-formats-rail-20261221`). La bascule suit donc ce dessin et non un emplacement provisoire (voir Constats).

## PRESERVE / CHANGE / FORBIDDEN

| | Éléments |
|---|---|
| **PRESERVE** | Vue en liste (`ProgramCatalogueBody`) : cartes `ProgramCatalogueCard`, actions glissées (Enregistrer comme modèle, Dupliquer, Terminer), confirmation de fin ; zone de contexte (Actifs · Terminés, Rechercher, Filtre, Tri) ; états vide et erreur ; vue au lancement = liste ; bouton flottant « Créer » ; « Rattacher un programme » et « Partir d'un de mes programmes ». |
| **CHANGE** | Nouvelle vue carrousel. Bascule « Liste \| Carrousel » ajoutée à droite de la ligne 1 de la zone de contexte de la liste, au moyen d'un nouvel accessoire facultatif `viewToggle` de `ProgramContext`. Lecture du ressenti et de la douleur par programme (`ProgramRepository.executionFeedbacks`). Données de la carte (`ProgramService.carouselDetails`). Noms des séances fournis au service (`sessionNames`). |
| **FORBIDDEN** | Retirer ou modifier la liste, ses cartes, sa recherche, son filtre, son tri, ses actions glissées ou ses états vides ; changer la vue au lancement. |

Contrôle PRESERVE :
- `ProgramCatalogueBody`, `ProgramCatalogueCard`, `programSwipeActions` et `ProgramTerminationDialog` sont inchangés (diff vide sur ces fonctions).
- `ProgramContext` reçoit seulement un accessoire facultatif ; s'il est absent, le rendu est identique. « Rattacher un programme » ne le passe pas.
- `programView` vaut `"LIST"` à l'ouverture.
- Les suites existantes de la liste passent sans modification : `ProgramScreens`, `ProgramChoiceSheet`, Catalogue.

## Constats

- **Données :**
  - Avancement : `PlanningService.periodProgress`, déjà utilisé par la carte PROG 7f, s'applique aussi aux programmes à venir (0 / N).
  - Ressenti et douleur : lus depuis `execution_feedback` et `execution_pain_readings` (moment `AFTER`) pour les exécutions dont `executions.program_id` désigne le programme (même référence figée que l'historique, D-547).
  - Prochaine séance : premier créneau non commencé de la période, à l'heure courante ou après ; le nom affiché est celui de sa première séance.
- **Réutilisé :**
  - `ProgramCatalogueFrieze` (frise de PROG 7f, sans modification) ;
  - `PainTrackingSymbol` ;
  - `formatPhoto` et `useProfileSilhouette` ;
  - `painColor`, couleur de l'échelle de douleur ;
  - `formatPeriod`, `programDurationShort` et `programWeek` ;
  - `formatHour` ;
  - les libellés du ressenti de l'écran de fin de séance.
- **Bascule :** j'ai d'abord posé `SegmentedControl` en variante inline à un emplacement provisoire, puis je l'ai remplacé par le dessin Figma dès qu'il a été publié :
  - contrôle de 78 × 32, fond blanc à 60 % ;
  - pastille blanche de 36 × 26 sous l'option sélectionnée, placée à droite ;
  - pictogrammes liste et carrousel ;
  - l'ordre des options s'inverse d'une vue à l'autre.

  Aucun composant partagé n'avait cet aspect : `ListGridToggle` est différent (liseré bleu, segment plein). J'ai donc créé `ProgramViewToggle`.
- **Emplacements :**
  - carrousel : sur la ligne « Actifs (N) », à gauche de « Terminés (N) › », écart de 12 (PROG 7g) ;
  - liste : à droite de la ligne 1 de la zone de contexte, via l'emplacement `summaryAccessory` existant de `CatalogueContextZone`.

  Le dessin de PROG 7f montre des pastilles « Actifs · À venir · Terminés » qui n'existent pas dans la liste actuelle. Elles ne sont pas développées (liste inchangée).
- **Mise en page du carrousel :** pas de zone de contexte. C'est la bande courte sous les onglets, comme sur PROG 7g où « Actifs (N) » est juste sous les onglets. Le contenu défile verticalement si l'écran est trop petit.

## Accès aux actions glissées

Les actions glissées restent dans la vue en liste, accessible par la bascule. Elles ne sont pas reprises dans le carrousel, comme le prévoit le DSF §3. Aucune action n'est devenue inaccessible.

## À CLARIFIER

1. **Libellé du bloc du ressenti :** j'affiche « Ressenti : Bien » (dernier niveau), par analogie avec « Douleur : 2/10 ». Sans mesure : « Ressenti : — ».
2. **Sens des colonnes du ressenti :** la hauteur croît de Très mal (la plus basse) à Très bien (la plus haute). Le DSF ne fixe pas le sens.
3. **Hauteur des colonnes de douleur :** Figma ne dessine que les valeurs 2 à 5 (pente de 2,4). Je l'ai ramenée à la rangée de 20 sur toute l'échelle (0 → 4, 10 → 20).
4. **Pastille d'évolution :**
   - masquée s'il y a moins de deux mesures ;
   - rouge pour une hausse et grise pour une stabilité, sur le modèle de la verte dessinée ;
   - libellés « +2 pts » et « 0 pt ».
5. **Prochaine séance :**
   - créneau de plusieurs séances : seule la première est nommée ;
   - aucune séance à venir : le bloc est masqué ;
   - le chevron n'ouvre rien, car aucune destination n'est définie ;
   - l'heure suit le format de l'application (« demain à 8 h ») et non celui de la maquette (« 8h00 ») ;
   - date au-delà de demain : « lundi 12 août à 7 h 30 ».
6. **Écran plus étroit que 402 :** la carte se réduit sous 354 pour que la suivante dépasse encore de 20.
7. **Aucun programme actif :** j'affiche « Aucun programme actif. » sous la ligne « Actifs (0) ».
8. **Statut « À venir » sur la photo :** point gris #8A8F9C et texte #333840, comme dans Figma. La carte de la liste (PROG 7f) l'affiche en bleu.
9. **Nom de la séance :** en Semi Bold 13 selon le DSF ; Figma le dessine en Medium.

## Synchronisation code / documentation

Classe B : D-721 et décision de Hermann du 24/12/2026 sur la bascule.

La source normative (DSF, registre D-721, CE-PROG-01) n'existe que sur la branche de l'autre session, `feat/composition-formats-rail-20261221`. Elle n'est pas fusionnée et n'a pas été fusionnée par cette mission. Elle décrit déjà la bascule (`f77853ac7`, `2f17e5b50`).

Aucune correction documentaire n'est à préparer : le code rejoint cette source. Les interprétations ci-dessus sont notées À CLARIFIER et ne sont pas promues en règles.

## Preuves et tests

- `tsc --noEmit` : 0 erreur.
- `jest --maxWorkers=2 src/features/programs/__tests__/programActiveCarousel.d721.test.tsx` : 9 tests réussis.
  - Calculs : 8 colonnes au plus, couleur de l'échelle, évolution, ressenti, pourcentage, date de la prochaine séance.
  - Carte : programme en cours avec douleur ; ressenti à la place de la douleur ; programme non commencé.
  - Bascule.
  - Service, sur base SQLite en mémoire : séances prévues, ressenti et douleur ordonnés, prochaine séance ; programme sans planification.
- `jest --maxWorkers=2` sur programmes, domaine programmes, i18n, Catalogue, ProgramChoiceSheet et base de données : 163 suites réussies (3 ignorées), 1431 tests réussis.

## Hypothèses non démontrées

- Rendu, défilement et aimantation des cartes, chevauchement avec le bouton flottant, taille de la bascule dans la zone de contexte de la liste (ligne 1 de hauteur fixe) : non vérifiés sur appareil.

## Éléments non corrigés ou hors périmètre

- Pastilles « Actifs · À venir · Terminés » de PROG 7f : non développées (liste inchangée).
- Tableau de bord (chevron) : reporté après le MVP.

## Vérifications restant à faire sur iPhone

- Catalogue › Programmes : la liste s'ouvre comme avant ; la bascule est à droite de « Actifs · Terminés ».
- Carrousel :
  - « Actifs (N) », bascule et « Terminés (N) › » ;
  - cartes aimantées, la suivante qui dépasse, points de pagination ;
  - « Terminés » ouvre la liste filtrée sur Terminés ;
  - « Gérer le plan et les phases » ouvre la configuration.
- Données réelles : douleur et ressenti en colonnes, prochaine séance.

## Fichiers modifiés

- `src/features/programs/ProgramActiveCarousel.tsx` (nouveau)
- `src/features/programs/programCarousel.ts` (nouveau)
- `src/features/programs/__tests__/programActiveCarousel.d721.test.tsx` (nouveau)
- `src/features/programs/ProgramCatalogue.tsx` (accessoire facultatif `viewToggle` de `ProgramContext`)
- `src/features/programs/ProgramService.ts`
- `src/domain/programs/ProgramRepository.ts`
- `src/infrastructure/database/repositories/SqliteProgramRepository.ts`
- `src/features/sessions/CatalogueScreen.tsx`
- `src/features/sessions/SessionServiceProvider.tsx`
- `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts`

## Commit final et état Git

Voir le message de clôture : commit de livraison sur la branche, fusion dans `integration/fortime-programmes-20261211`, poussés.

## Recette du 24/12/2026 — contenu fixe et abaissé

Demande de Hermann (vidéo) : « baisser le contenu de l'écran et qu'il soit fixe ». Le défilement vertical du carrousel est retiré (conteneur fixe à la place du ScrollView) et la ligne « Actifs (N) » est abaissée (marge haute 8 → 24). Classe D (présentation). Tests : tsc 0 ; carrousel + Catalogue 80/80.

## Recette du 24/12/2026 (2) — retouches de la carte et zone de contexte commune

Demandes de Hermann (captures 17:01) et suites données :
- **Durée sous les dates :** les dates sont sur une ligne, puis « 13 sem. · Semaine 1 sur 13 » sur la ligne suivante.
- **Frise :** bandes de 24 de haut au lieu de 16. C'est une option `barHeight` de `ProgramCatalogueFrieze`, utilisée par le carrousel seul ; la carte de la liste est inchangée.
- **Photo :** 190 de haut au lieu de 170.
- **Centrage :** carte centrée horizontalement ; les voisines dépassent d'au moins 12 de chaque côté.
- **Zone de contexte :** celle de la liste sert aux deux vues (« Actifs N · Terminés N », bascule, Rechercher, Filtre, Tri).
  - La ligne propre au carrousel (« Actifs (N) », bascule, « Terminés (N) › ») est retirée. [D-721 : carrousel sans zone de contexte — remplacé.]
  - En carrousel, la recherche filtre les programmes actifs.
  - Choisir « Terminés » repasse à la liste filtrée sur Terminés ; passer au carrousel sélectionne « Actifs ».
- **Bas de la carte :** elle occupe toute la hauteur, avec le bouton « Gérer le plan et les phases » posé en bas. Il n'y a plus de blanc sous le liseré.

Classe B (décision explicite de Hermann). La source normative (DSF D-721 §1 : « Ni recherche, ni filtre, ni tri » ; photo de 170) est sur la branche de l'autre session et n'est pas fusionnée. Annotation à reporter : préparée dans ce rapport, non appliquée.

Tests : `tsc` 0 ; eslint propre ; programmes et Catalogue : 545 tests réussis sur 545.
