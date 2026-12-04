# Recette du 04/12/2026 (fin de journée) — écarts du cahier jusqu'au lot 29 inclus et remarques générales

## Identifiant et objectif

Demande de Hermann (04/12/2026) : « Tu peux corriger les écarts jusqu'au lot 29 inclus, et les autres remarques. », précisée ensuite : « je voulais dire le lot 49 inclus ». Puis : « Un correctif à appliquer : quand on déplace un format dans un circuit, il rétrécit en largeur ». Source : cahier de recette en ligne (version 81), résultats relus dans sa base (461 lignes) et remarques générales (« constats », mises à jour à 15:23).

Lignes KO trouvées (toutes les lignes KO du cahier ; aucune n'est d'un lot postérieur au lot 49) : n369 `e4-deplacement` (lot 48, écart h1–h4), n347 `cf2-modifier-mvts@v2` (lot 47), n311 `cf-creer@v2` (lot 48), n244 `r32-carte@v2` et n246 `r32-modale-orange@v2` (lot 33). Remarques générales : a, b, c, e, f, g, q.

## Branche et commit de départ

`recette/agenda-axe-20261124` @ `f3eb46d1d`, arbre propre. Trois agents délégués (modale « Modifier », Déroulé, latences), sans commit ; intégrés et contrôlés ici.

## Constats, causes et modifications

### Écart h (n369) et remarque c — exercice qui disparaît près d'un format ; format qui doit s'ouvrir
- **Cause démontrée** (banc d'écran) : pendant un déplacement, une carte de format (D-642) offrait, comme un Circuit replié, sa « fin » au milieu de sa boîte, mais sans s'ouvrir à l'arrêt ; un exercice lâché près d'elle (en descendant sous le format, ou en remontant) entrait dans le format replié — invisible (h1, h3, remarque c).
- **Correction** (`CompositionScreen.tsx`) : une carte de format est traitée comme un Circuit replié (`effectiveLayoutCollapsed`) : visée comme affichée, et l'arrêt d'une carte d'exercice sur elle (500 ms) l'**ouvre en cartes de mouvements** (rendu existant des membres de Circuit : emplacements, zones buy-in / boucle / buy-out et leurs règles de Rôle existantes, place ouverte animée). Format refermé à la fin du geste. Lâchée sur une carte encore repliée, l'exercice prend l'emplacement admis le plus proche hors du format (`withoutFoldedFormatDrop`) — il ne disparaît plus.
- **h2 / h4** (carte For time « bloquée » en montant) : **non reproduit** au banc (carte repliée ou dépliée, For time à un et deux mouvements, AMRAP) ; aucune correction. À revoir sur iPhone (vidéo bienvenue).

### Remarque e — sortir un mouvement d'un format
- **Cause** : depuis D-645, un format déplié montre son tableau ; ses lignes ne se déplacent que dans leur bloc.
- **Correction** (`ForTimeBlocks.tsx`, `FormatModelScreen.tsx`, `CompositionScreen.tsx`) : dans la Composition, une ligne portée à plus d'une ligne au-delà du haut du premier bloc (ou du bas du dernier) fait sortir le mouvement du format, posé juste avant (ou après) sa carte — règle de sortie existante (D-622 : aucune confirmation, exercice libre) ; le format déplié se replie. Le réordonnancement dans un bloc est inchangé.

### Remarque a — périmètre pointillé qui dépasse
- **Cause** : le cadre d'enveloppe d'une carte de format reprenait le débord et l'arrondi d'un Circuit (colonne + 6), alors que la carte est en retrait de 4 comme une carte d'exercice.
- **Correction** (`envelopeFrameShapeOf`) : cadre sur les bords de la carte, arrondi d'une carte ; une carte de format n'élargit plus un périmètre.

### Carte de format qui rétrécit dans un Circuit
- **Cause** : posée dans un Circuit, la carte de format recevait le retrait du niveau Séance (`formatCardOutset`, 4 de chaque côté) en plus de la liste du Circuit déjà élargie — 8 de moins que les cartes d'exercice voisines.
- **Correction** (`LayoutNestedFormatCard`) : plus de retrait ; même largeur que les cartes voisines.

### Remarque g — espace entre la carte de format et les options du glisser gauche
- **Cause** : seule la ligne de synthèse glisse (remarque e du matin), sur le fond teinté immobile de la carte — l'écart de 8 prévu (`SWIPE_ACTIONS_GAP`) restait teinté, invisible.
- **Correction** (`FormatCard.tsx`) : la ligne glissée porte la teinte ; l'écart découvre le fond. Rendu au repos inchangé.

### Remarque b — Déroulé : hauteurs des colonnes (agent)
- **Cause** : dans le Déroulé des cartes de format (`formatTimeline.ts`), Renforcement, Tabata, HIIT et 30/30 donnaient à toutes les séries d'un mouvement l'objectif de sa première série, et un seul mouvement sortait avant le calcul des hauteurs.
- **Correction** : hauteur proportionnelle à l'objectif de chaque série, règle existante (§ 15 règle 3, recette du 16/11/2026 : rapport au plus grand objectif de même unité, plancher 0,35). Libellé de chaque bloc = objectif de sa série (séries variables). Autres formats inchangés.

### n347 cf2-modifier-mvts et remarque f — modale « + Modifier » (agent)
- Cartes de la liste au format des cartes figées (`SelectedMovementCard`, carte partagée) ; photo → fiche du mouvement (`/movement-sheet`) ; « Annuler » retiré quand la modale vient d'un format (gardé pour « Utiliser un mouvement existant »).
- Mouvement ajouté qui disparaît / retiré qui se resélectionne : correction **défensive** — la sélection d'ouverture n'est posée qu'une fois et n'écrase plus les touchers (`seededRef`). Cause sur iPhone non démontrée (piste : relance de la lecture du catalogue ; React Compiler actif sur l'appareil seulement).

### Remarque q — latences (agent)
- Catalogue des mouvements : membres des familles tirés de la lecture complète déjà faite (`familyMembersOf`) au lieu d'une requête par famille (`MovementCatalogueService.ts`).
- Agenda, passage d'un jour à l'autre : sections plus recréées à chaque toucher (dépendance `pendingTarget` retirée, lue par référence ; régression du 22/11, commit 1d017b660).
- Non corrigés (refonte nécessaire, décision à prendre) : appui sur « Séances » du Catalogue (liste non virtualisée montée d'un coup) ; Agenda ↔ Routines (vues démontées et relues à chaque bascule).

### n311 cf-creer@v2, n244 / n246 r32
- cf-creer@v2 : la note est la demande de l'étape 4 ; livrée par `f3eb46d1d` — nouvelle version de la ligne au cahier.
- r32 (lot 33, 02/12) : l'attendu « carte orange, valeurs orange » est remplacé par D-622 (entrée dans un format : valeurs reprises **sans** orange), livré le 02/12 (`40cb30282`). Le constat de Hermann (« la carte n'est pas en orange ») est le comportement D-622 : aucune correction ; nouvelles versions des lignes au cahier.

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Règles de déplacement du domaine (aucun fichier `layout*.ts` du domaine modifié), règles de Rôle et de sortie (D-622), dépliage D-645, réordonnancement d'une ligne dans son bloc, chronologie D-630, carte au repos, primitives natives | `CompositionScreen.tsx`, `FormatCard.tsx`, `ForTimeBlocks.tsx`, `FormatModelScreen.tsx`, `formatTimeline.ts`, `MovementSelectionScreen.tsx`, `MovementCatalogueList.tsx`, `SelectedMovementCard.tsx`, `MovementCatalogueService.ts`, `CalendarWeekScreen.tsx` | Fusion, rebase, reset, push, stash, refonte des listes |

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur.
- `CompositionScreen.deposeFormat0412.test.tsx` (nouveau, 5 tests) : lâcher sans arrêt sur une carte de format → posé hors du format ; arrêt → format ouvert en cartes, refermé après ; ligne portée au-dessus / au-dessous du tableau → mouvement sorti avant / après la carte ; ligne portée dans son bloc → réordonnée (inchangé). Les deux premiers échouent sur l'ancien comportement (vérifié).
- `formatTimeline.recette0412.test.ts` (nouveau) ; `MovementSelectionScreen.cf2modifier.test.tsx` (+5) ; `MovementCatalogueService.b1.test.ts` (+2) ; `CalendarWeekScreen.integration.test.tsx` (+1).
- Jest complet : voir « Complément ».

## Complément — Jest complet

`npx jest --maxWorkers=3` : 567 suites sur 569 (557 vertes, 10 en échec, 2 ignorées) ; 7 640 tests (7 571 verts, 27 en échec, 42 ignorés). Un échec nouveau (`legacyModeConfinement` : garde lexicale sur une variable nommée `target` comparée à `null`) corrigé ensuite (variable renommée) et revérifié avec les suites d'écran des formats (20 tests verts) ; `tsc` propre. Les 26 restants sont les préexistants (mêmes 9 suites que `2026-12-04_FORMAT-OBJET-ETAPE4.md`).

## Hypothèses non démontrées / à vérifier sur iPhone

1. Déplacer un exercice libre autour d'un EMOM, d'un AMRAP, d'un For time : il ne disparaît plus ; s'arrêter sur un format l'ouvre en cartes, déposer en boucle (et en buy-in / buy-out selon les règles de Rôle existantes).
2. h2 / h4 : monter une carte For time au-dessus d'un exercice libre (non reproduit au banc).
3. Format déplié : porter une ligne au-delà du tableau → le mouvement sort du format.
4. Périmètre pointillé d'une carte de format ; écart visible au glisser gauche d'une carte de format.
5. Déroulé : hauteurs des colonnes de Renforcement, Tabata, HIIT, 30/30.
6. Modale « + Modifier » : ajout et retrait d'un mouvement (correction défensive), cartes de la liste, photo → fiche, plus d'Annuler.
7. Catalogue des mouvements et changement de jour de l'Agenda plus rapides.

## À CLARIFIER (Hermann)

1. Remarque c : dépôt en **buy-in / buy-out** depuis l'extérieur — la règle écrite (§ 6 bis 2, 04/11/2026) fait entrer un exercice venu d'ailleurs dans la boucle ; les zones buy-in / buy-out ne se changent que par le Rôle. Faut-il que la zone de dépose fixe le Rôle ?
2. Remarque q : Catalogue « Séances » et Agenda ↔ Routines demandent une refonte (liste virtualisée, vues gardées montées) — à décider.
3. Déroulé Renforcement à séries variables : libellé de chaque colonne = objectif de sa série (changé avec la hauteur). Attendu ?

## Synchronisation code / documentation

- Classe A : b (§ 15 règle 3), r32 (D-622), h (règle de déplacement existante), cf2 points 1 et 3 (D-572).
- Classe B (demandes explicites de Hermann du 04/12/2026, citées ci-dessus) : c (format ouvert à l'arrêt d'une carte), e (sortie d'un mouvement par le tableau), a, g, cf2 points 2, 4 et 5. Formulations à reporter dans Formats § 9.9 / D-645 et le registre ch. 07 (branche de documentation) : **à reporter**, non fait dans cette livraison (la source normative n'est pas sur cette branche).
- Classe D : q.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit dédié sur `recette/agenda-axe-20261124`, non poussé, aucune fusion. Hash : compte rendu de livraison.
