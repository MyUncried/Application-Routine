# 2026-12-30 — CARTE-SEANCE-OBJECTIFS

## Identifiant et objectif

Nouvelle présentation de la carte de séance du catalogue des Séances (Figma `16218:31014`, « Cartes objectifs à gauche ») et retrait des parenthèses des noms de mouvements à l'affichage. Demande de Hermann du 30/12/2026 (texte complet : `_bmad-output/CARTE-SEANCE-OBJECTIFS/spec.md`).

## Branche et commit de départ

`integration/fortime-programmes-20261211`, commit `1903d7d5e30cfd21838fdb32f7f0b12a7b6d4012`.

## Périmètre demandé

Carte du catalogue des Séances : ligne 1 (nom + étiquette de format), corps en deux colonnes (objectifs / carrousel de photos + « Équipements »), ligne du bas (pastille + Démarrer avec durée), marges. Utilitaire unique de nom sans parenthèses. Tests de la carte. Signaler : autres écrans avec parenthèses, champs manquants, conflit carrousel / glissé, sort de la carte repliée de 72.

## Périmètre réellement traité

- La carte du catalogue est `SessionCatalogueCard` (c'est elle que rend `SessionCatalogueList`). `SessionCard.tsx` est la carte repliée de 72 (sélection de la Planification, Agenda, Historique via `SessionVisual`) : **non modifiée**, et `sessionMosaic` / `mosaicLayout` y restent (encore utilisés).
- Projection : ajout de `objectives` (tours + lignes séries / cible / nom), sans changer les champs existants.
- Carrousel : images de `projection.mosaic` (`distinctMovementsOf`), rendues par `MediaPreview` avec les mêmes arguments que la mosaïque de `SessionCard` (`crop: { box, view }`, `isVideo`, photo illisible retirée). Seules la disposition et la taille changent.

## Constats

- **Valeurs** : séries et cible lues dans la prescription réelle (`catalogueMovementsOf` → `formatOccurrencePrescription`). Aucune valeur inventée. Notation de l'app conservée (« 45″ », pas « 45’’ » comme sur Figma).
- **Champs manquants** : un mouvement aux paramètres à compléter ou à vérifier n'a pas de cible. Ses colonnes séries / × / cible restent vides, son nom s'affiche.
- **Volumes réunis** (même mouvement à deux endroits, « 3 × 20″ + 1 × 20″ ») et séries variables : non découpables en colonnes sans perte → texte entier dans la cible, et la colonne s'élargit pour toute la carte.
- **Conflit carrousel / glissé** : le défilement n'est actif que si les photos dépassent la zone (trois photos ou plus), sans rebond. Avec une ou deux photos, le glissé reste à la carte. Avec trois photos ou plus, un glissé horizontal commencé sur les photos fait défiler les photos et ne révèle sans doute pas Planifier / Dupliquer / Archiver. Le glissé reste possible ailleurs sur la carte. Non vérifié sur iPhone.
- **Carte repliée de 72** : inchangée.

## Preuves et tests

- `npx jest --maxWorkers=2` : `SessionCatalogueCard.test.tsx` (27 tests), suites `CatalogueScreen*`, `SessionCatalogueList*`, `sessionCatalogue*`, `SessionCard.test.tsx`, `EmptySessionOpenFlow` (215 tests) ; suites dépendantes (176 tests, 2 ignorés), dont `SessionCompositionTree.e3` (12/12 après mise à jour). Tout passe.
- `npx tsc --noEmit` : propre.

## Complément du 30/12/2026

Étiquettes de tous les formats utilisés (« Format libre » sans format) ; plusieurs formats : rangée qui défile, zone de 148. Tests de la carte et des écrans dépendants rejoués : 43/43 ; tsc propre.

## Complément 2 du 30/12/2026 — notation des répétitions, étiquette au bord droit

Objectifs reconstruits depuis la structure : « N × » sur le premier mouvement d'un circuit ou d'un cycle, « + » sur les suivants ; en-tête « AMRAP 12′00″ : » (AMRAP, EMOM, For time avec temps limite, Death by) puis « + » partout ; séries propres dans la colonne du multiplicateur (« + 2 × »). Ligne « N tours de : » retirée. Étiquette(s) du format au bord droit (nom en `flex: 1`). Tests : carte 31/31, écrans dépendants 80/80 ; tsc propre.

## Complément 3 du 30/12/2026 — colonne des objectifs (recette du rendu)

Demande : deux colonnes (objectif complet aligné à droite, puis nom), largeur de l'objectif le plus large plafonnée à 45 %, un seul multiplicateur, séries variables en plage, « 2 × échec ». PRESERVE (photos, équipements, étiquettes de format, spécialité, durée, Démarrer) : non touchés — seuls `Objectives`, ses styles et le calcul des lignes changent. FORBIDDEN (contenu des séances, calculs de durée) : rien de modifié, lecture seule.

Réalisé : `CatalogueObjectiveLine` porte un seul texte `objective` ; tête de ligne numérique (« + », nombre de fois multiplié) ; `objectiveVolumeOf` (plage, échec) ; colonne objectif sans largeur fixe (`maxWidth: 45%`, absente si aucun objectif). Tests : carte 33/33 ; suites `src/features/sessions` et `src/features/catalogue` : 2468 passés, 2 échecs dont 1 corrigé (sélecteur de noms d'e7 qui prenait aussi les noms des objectifs ; attente d'e3 « 18 × 12 rép. ») ; tsc propre.

Échec antérieur, hors périmètre : `CatalogueLifecycle.e7` (« Dupliquer, Archiver… ») cherche `catalogue-filter-action-clear`, bouton retiré par `ba9d66cfd` (D-722, 27/12/2026) — non modifié.

À vérifier sur iPhone : « Air squat douleur », « Air squat For Time Pause go », « Test de valeurs saisies », « Mobilité du matin » — noms lisibles, objectifs alignés à droite.

## Complément 4 du 30/12/2026 — séries à l'échec

« 2 × à l’échec » à la place de « 2 × échec » (Hermann : « écrire "2x à l'échec" »). Tests de la carte rejoués.

## Complément 5 du 30/12/2026 — « N tours » sur une ligne à part

En-tête « N tours : » pour tout circuit compté en tours et tout cycle joués plus d'une fois ; « N × » du premier mouvement retiré ; cycle d'un seul circuit : total des tours sur une ligne. Tests de la carte et des écrans Séances / Catalogue rejoués (résultats dans le compte rendu).

## Complément 6 du 30/12/2026 — « + » sous les en-têtes de format

Premier mouvement sous un en-tête AMRAP, EMOM, For time avec temps limite ou Death by : sans « + » (même règle que « N tours : »).

## Complément 7 du 30/12/2026 — colonne des objectifs au plus près

Objectifs à la largeur de leur texte, poussés à droite (`alignItems: flex-end`) au lieu d'un texte étiré aligné à droite. Hypothèse non démontrée : sur iOS, `textAlign: right` faisait mesurer chaque objectif à 45 %. Tests de la carte : 33/33.

## Complément 8 du 30/12/2026 — carrousel structuré (remplace la colonne des objectifs)

Demande de Hermann du 30/12/2026 (texte intégral dans la spec du lot) : nouvelle présentation de la carte, qui remplace la colonne des objectifs des compléments 1 à 7 (non poursuivie). Classe **B** ; complément de D-730 préparé, non appliqué. Figma lu : « Catalogue des séances — Carrousel structuré (proposition) » (nœud 16267:31084).

Réalisé : ligne 1 (titre 2 lignes, pastille à droite) ; ligne 2 grise « formats · N mouvements · Équipements : … / Sans équipement » (deux formats puis « +N ») ; cadre #ECEEF2 avec carrousel d'une vignette par occurrence de mouvement (photo 96, nom 2 lignes sans parenthèses, objectif propre), traits de structure au-dessus (circuit « N tours », format « AMRAP 12′00″ »…, cycle « N passages » un niveau au-dessus), fondu 32 au bord droit, bouton « ▶ Démarrer la séance · ⏱ durée » centré. Supprimés : notation « N tours de : » et « N × / + », colonne des objectifs, ligne Équipements sous les photos, pastille de format, cercle du symbole lecture.

Écarts Figma retenus selon le texte : nom sur 2 lignes (Figma : 1) ; fond de carte blanc conservé (Figma : gris clair) ; pastille à la largeur du texte (Figma : 138 fixe).

Interprétations : durées des étiquettes dans la notation de l'app « 12′00″ » (Hermann écrit « 12′ ») ; circuit d'un seul tour et cycle d'un seul passage sans trait ; N = nombre de vignettes ; vignette sans photo = illustration de son format ; carte archivée : durée seule, sans bouton.

Tests : `tsc --noEmit` propre ; carte 28/28 ; suites ciblées (carte, e3, e7, EmptySessionOpenFlow, seancesUnTemps, CompositionScreen.recette1) 55/56, le seul échec étant e7 `catalogue-filter-action-clear`, antérieur et inchangé. Large passe `src/features/sessions src/features/catalogue` : 2462 réussis, 42 ignorés, 3 échecs — e7 (antérieur), EmptySessionOpenFlow (attente corrigée ensuite : la ligne 2 complète « Format libre · 0 mouvement · Sans équipement »), CompositionScreen.recette1 (réussi seul, échec dû à la charge des 2 workers).

## Hypothèses non démontrées

Comportement du geste sur iPhone (carrousel contre glissé des actions) ; rendu réel (hauteur ≈ 166–170). Complément 8 : position des traits et des étiquettes au-dessus des vignettes, fondu du bord droit, défilement du carrousel.

## Modifications réalisées

Voir « Fichiers modifiés ». Classe documentaire **B**. Entrée de registre **préparée, non appliquée** (`_bmad-output/CARTE-SEANCE-OBJECTIFS/spec.md`).

## Éléments non corrigés ou hors périmètre

Autres écrans du catalogue qui affichent encore les noms avec parenthèses (non modifiés) : liste et grille des Mouvements (`MovementCatalogueList`, `MovementCatalogueGrid`), fiche mouvement (`MovementScreen`, `MovementSheetCards`), résultats de recherche (`MovementResultCard`), composition d'une séance (cartes d'exercice), carte repliée de 72 (`SessionCard`, sélection de la Planification).

## Vérifications restant à effectuer sur appareil réel

Complément 8 : séance libre (aucun trait), séance en circuit, séance cycle + circuit + format (traits et étiquettes), séance sans équipement. Avant le complément 8 : rendu de la carte, alignement des colonnes, carrousel (deux photos entières + début de la troisième), glissé des actions depuis les photos et depuis le reste de la carte, appui sur une photo (ouvre la séance), pastille (menu), Démarrer.

## Fichiers modifiés

- `src/features/sessions/SessionCatalogueCard.tsx`
- `src/features/sessions/sessionCatalogueProjection.ts`
- `src/features/activities/movementDisplayName.ts` (nouveau, complément 1)
- `src/shared/i18n/resources/fr.ts`, `enCore.ts`
- Tests : `SessionCatalogueCard.test.tsx`, `CatalogueScreen.seancesUnTemps.test.tsx`, `EmptySessionOpenFlow.integration.test.tsx`, `SessionCompositionTree.e3.test.tsx`, `CatalogueLifecycle.e7.integration.test.tsx`
- `_bmad-output/CARTE-SEANCE-OBJECTIFS/spec.md`, ce rapport

## Commit final et état Git

Commit de livraison unique contenant ce rapport (hash communiqué dans le compte rendu) ; branche poussée sur `origin`, arbre propre.

## Complément 9 — étiquettes « AMRAP 12′ » (30/12/2026)

- Demande : réponses « la deuxième » (étiquette « AMRAP 12′ ») et « non » (pas de trait « 1 tour »).
- Modification : `sessionCatalogueProjection.ts` (`uncountedFormatLabel`, « ′00″ » → « ′ » sur l'étiquette seule) ; test de la carte ajusté + cas « AMRAP 12′30″ ».
- Tests : tsc propre ; `SessionCatalogueCard.test.tsx` 28/28.
- Classe B ; spec du lot mise à jour ; cahier inchangé (présentation).
- Appareil réel : étiquettes à vérifier sur iPhone (non vu).

## Complément 10 — écart « L'affichage ne correspond pas exactement à la séance » (31/12/2026)

- Constat (captures iPhone, séance « HIIT ») : « EMOM 1′ » sans tours ; trait « EMOM » par mouvement ; « 6 × » répété ; « HIIT · 6 tours » au lieu de « 6 séries ».
- Causes : chaque membre d'un circuit EMOM porte aussi le format EMOM et recevait son propre trait ; les séries des membres d'un EMOM portent les tours ; le compte des modèles venait de `repeatCount` au lieu de la pastille de la Composition (`modelStateOfCircuit` → `seriesCount`).
- Modification : `sessionCatalogueProjection.ts` (`circuitCountOf`, trait de mouvement hors circuit seulement, séries égales au compte omises dans un format) ; clé i18n `catalogueCard.roundUnit` retirée (inutilisée) ; test de régression « séance HIIT ».
- Tests : tsc propre ; carte 29/29 ; ciblés (carte, e3, e7, EmptySessionOpenFlow, seancesUnTemps, projection) 127/128, seul échec e7 préexistant `catalogue-filter-action-clear`.
- Classe A ; spec du lot mise à jour ; cahier : n° 932 en v2.
- Appareil réel : à vérifier sur iPhone (non vu).

## Complément 11 — ligne 2 et nom du format (31/12/2026)

- Demandes : retirer le format et le nombre de mouvements sous le nom ; équipements sans doublon et sans « Aucun » ; nom du format en noir et en gras sur les étiquettes.
- Modification : `SessionCatalogueCard.tsx` (`sessionInfoLine`, `blockTitle`), `sessionCatalogueProjection.ts` (`sessionEquipmentNames`, `CatalogueBlock.title`), `dimensionReferentials.ts` (`equipmentPartsOfText`, `equipmentSlotsOfText` inchangé en sortie) ; clés i18n `freeFormatLabel`, `movementCount` retirées.
- Tests : tsc propre ; ciblés 127/128 (seul échec e7 préexistant) ; suites des référentiels 131/131.
- Classe B ; spec du lot mise à jour ; cahier : n° 279 en v3.
- Appareil réel : à vérifier sur iPhone (non vu).

## Complément 12 — pastille alignée, marge du haut (31/12/2026)

- Modification : `SessionCatalogueCard.tsx` (`specialtyPill` : remontée 2 rendue en bas, 8 à droite rendus à gauche ; `CARD_PADDING_TOP` = 8 + 2).
- Tests : tsc propre ; ciblés 128/129 (seul échec e7 préexistant).
- Cahier inchangé (présentation). Appareil réel : à vérifier sur iPhone (non vu).

## Complément 13 — séance à un seul mouvement (31/12/2026)

- Modification : `SessionCatalogueCard.tsx` (`SingleMovement`, `VignettePhoto`, `usePhotoMemory`, `BlockLabelText` extraits du carrousel sans changement de rendu).
- PRESERVE : carrousel à partir de deux mouvements, séance sans mouvement, en-tête, ligne 2, bouton (même composant, même action).
- Tests : tsc propre ; ciblés 130/131 (seul échec e7 préexistant) ; deux tests ajoutés (Death by, AMRAP).
- Classe B ; spec du lot mise à jour ; cahier : n° 935.
- Appareil réel : « Air squat New » et « AMRAP TEST » à vérifier sur iPhone (non vu).

## Complément 14 — marge du bouton, séance à un mouvement (31/12/2026)

- Demande : « il faut préserver la large entre la pastille démarrer et le bord du cadre ».
- Modification : `singleSide` retrait de 8 à droite. Classe D (présentation) ; cahier inchangé.
- Tests : carte 32/32.

## Complément 15 — durées « 1′00″ » sur les étiquettes (31/12/2026)

- Modification : `uncountedFormatLabel` rend la durée telle que la Composition l'écrit. Classe B ; cahier inchangé (présentation). Tests : carte 32/32.

## Complément 16 — marge droite du bouton à 12 (31/12/2026)

- `singleSide` : retrait de droite 12 (écart photo–bloc). Classe D ; cahier inchangé. Tests : carte 32/32.

## Complément 17 — couleur du nom de format (31/12/2026)

- Modification : `catalogueFormatColors.ts` (`contrastRatio`, `readableFormatColor`, fonctions pures) ; `CatalogueBlock.format` ; `BlockLabelText` en Semi Bold couleur du format.
- Tests : tsc propre ; nouvelle suite `catalogueFormatColors.readable` (Tabata #D12323, EMOM #256FAA, HIIT #5F712E, autres inchangés, ≥ 4,5:1) ; ciblés 142/143 (seul échec e7 préexistant).
- Classe B ; cahier : n° 936. Appareil réel : à vérifier (non vu).

## Complément 18 — AMRAP plus vif sur la carte (31/12/2026)

- `readableFormatColor` : base #5B6CF0 pour AMRAP (→ #505FD3). Classe B ; cahier : lignes n° 935 et 936 retirées à la demande de Hermann (« J'espère que tu ne mets pas de cas de test pour ces changements de format, je les valide déjà directement »). Tests : 35/35.
