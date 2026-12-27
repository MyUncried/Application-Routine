# 2026-12-27 — FILTRES-REFERENTIELS-RECETTE (compléments de recette de D-724)

## Objectif

Appliquer les décisions de Hermann du 27/12/2026 (recette des filtres des catalogues) :

1. **Matériel** : référentiel à 16 valeurs en 4 familles, qui remplace les 14 de D-724. Liste de Hermann, libellés exacts :
   « Sans matériel & Supports : `Poids du corps` · `Tapis / Sol` · `Chaise / Banc / Mur` ; Poids libres & Charges : `Haltères` · `Kettlebell` · `Barre & Disques` · `Medecine ball / Sandbag` · `Traîneau (Sled)` ; Élastiques & Suspension : `Élastiques` · `Sangles (TRX)` · `Barre de traction` ; Petit matériel & Cardio : `Corde à sauter` · `Box / Step` · `Swiss ball` · `Rouleau / Balle` · `Ergomètre` ».
2. **Pastille « Sans spécialité »** : « Mettre une pastille "sans spécialité" sur la carte. »
3. Compléments transmis par le coordinateur, décisions de Hermann du 27/12/2026 :
   - **A. Stretching** : « Ce n'est pas une spécialité, on doit rattacher les mouvements à l'une des spécialités. » Puis « Ok » à « Postural & Dos ».
   - **B. Format HIIT** : « un vignette ».
   - **C. Chiffre d'une option déjà cochée** : « afficher la "Contribution propre" (le nombre d'éléments correspondant à cette pastille, compte tenu des autres axes de filtres) ».

## Branche et commit de départ

- Branche : `fix/filtres-referentiels-recette`, dans le worktree `C:\Dev\KODJO-FILTRES2`.
- Départ : `origin/integration/fortime-programmes-20261211` = `93e6d1b14`. Ce commit contient la livraison FILTRES-CATALOGUES-PASTILLES (`ba9d66cfd`, `302aa15ff`).
- Source normative, en lecture seule : `origin/feat/composition-formats-rail-20261221` = `e0c85ab33`.

## Périmètre demandé / traité

| Élément | Traité |
|---|---|
| Matériel : 16 valeurs en 4 familles, libellés exacts | Oui (`EQUIPMENT_GROUPS`) |
| Migration 079 : fusions sans perte de rattachement ni doublon, puis retrait de la valeur fusionnée | Oui |
| Rameur et SkiErg → Ergomètre ; Aucun → Poids du corps | Oui, **rattachement à la lecture seulement, sans fusion en base**. Ce sont des déductions de la liste, **à confirmer par Hermann** |
| Matériels créés par l'utilisateur : conservés, en fin de liste et hors famille, comme les zones | Oui : menus des pastilles et feuilles globales des deux catalogues ; filtrage par sa propre valeur |
| Pastille « Sans spécialité » sur la carte, même place et même gabarit, appui = même menu, choix manuel = figées, « Recalculer » inchangé | Oui |
| Option « Sans spécialité » dans le filtre | Non codée (aucune nouvelle règle de filtre) ; voir À clarifier |
| A. Stretching → Postural & Dos | Oui, dans la table de correspondance des 18 |
| B. Vignette HIIT dans la grille des formats | **Non** : aucune ressource HIIT ; voir À clarifier |
| B. Pourquoi la vignette CORE_MOBILITY est désactivée | Analysé, non changé (voir Constats) |
| C. Contribution propre d'une option cochée, dans les deux catalogues | Oui |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** (vérifié par le diff et les tests) :
  - migrations 001 à 078 : effet inchangé. La 078 garde une copie figée de ses 14 emplacements, au lieu de lire le référentiel courant qui a changé. Les tests de la 078 passent quand ils migrent jusqu'à 78 ;
  - menu des spécialités d'une séance, figement et « Recalculer » ;
  - filtre par routine de l'Agenda (clés et noms, non touché) ;
  - chiffres des options non cochées (union) ;
  - puce à 0 grisée et décochable si cochée ;
  - carte, capsule de durée, Démarrer, photos ;
  - fondus et virtualisation ;
  - noms affichés du matériel sur la carte (texte enregistré, inchangé).
- **CHANGE** :
  - référentiel du matériel et ses rattachements par nom ;
  - migration 079 ;
  - valeur de filtre d'un matériel créé par l'utilisateur ;
  - groupes du menu Matériel et puces de Matériel des feuilles globales ;
  - pastille de spécialité sans spécialité ;
  - Stretching ;
  - chiffre d'une option cochée.
- **FORBIDDEN** (respecté) :
  - aucune fusion, aucun push, aucune écriture dans l'intégration ni dans les sources normatives ;
  - aucun navigateur ;
  - aucune règle de filtre nouvelle ;
  - aucune vignette inventée.

## Analyse historique (commits concernés)

- `013f6f21e` (24/12) : référentiel `equipment`, avec les 12 matériels fournis en 075 (`chaise`, `corde-a-sauter`, `medecine-ball`…), et les liens `movement_equipment`.
- `ba9d66cfd` (27/12, D-722 / D-723) :
  - `dimensionReferentials` (14 emplacements, rattachement par nom) ;
  - migration 078 (libellés des 14 ; Chaise et Corde à sauter conservées comme orphelines) ;
  - Stretching non rattachée ;
  - matériel créé par l'utilisateur ignoré par les dimensions ;
  - pastille absente sans spécialité.
- `302aa15ff` (27/12) : chiffre d'une puce = union. L'option cochée affichait le total courant, point mis « À clarifier ». Ce point est levé par la décision C.
- La 078 lisait le référentiel courant. Le passer à 16 valeurs aurait changé l'effet de la 078 sur une base en version 77. La copie figée dans la 078 corrige ce couplage, sans rien changer à son effet.
- `bb9598d8e` (26/12) : filtre par routine de l'Agenda (spécialités, matériel par noms bruts). Il n'est pas touché.

## Constats

- **Rattachements de la migration 079** :
  - le matériel `chaise` (fourni en 075) et tout matériel nommé « Chaise » vont vers `banc`, renommé « Chaise / Banc / Mur » ;
  - les matériels nommés « Sandbag » vont vers `medecine-ball`, renommé « Medecine ball / Sandbag » ;
  - les matériels nommés « Traîneau » vont vers `traineau`, nouvelle valeur « Traîneau (Sled) » ;
  - les liens sont déplacés avec `INSERT OR IGNORE`, donc sans doublon, puis la valeur fusionnée est supprimée ;
  - « Corde à sauter » (`corde-a-sauter`) prend sa place dans Petit matériel & Cardio ;
  - les libellés exacts sont appliqués, par exemple « Barre & Disques ».
- **Rameur, SkiErg, Aucun** :
  - ce sont des textes libres des fiches importées du catalogue pilote ;
  - ils sont rattachés à la lecture : Rameur et SkiErg à Ergomètre, Aucun à Poids du corps ;
  - un matériel créé par l'utilisateur avec ce nom serait rattaché de même, sans être supprimé ;
  - **ce sont des déductions, à confirmer par Hermann**.
- **Textes libres encore orphelins** (inchangé, non rattachés) :
  - « Traîneau lesté » ;
  - « Chaise stable » ;
  - « Table… » ;
  - « Brique facultative » ;
  - « Chaussures de course » ;
  - « Sol antidérapant ».

  Dans « Traîneau, corde », la partie « corde » reste orpheline : je ne l'ai pas rattachée à la corde à sauter.
- **Matériel créé par l'utilisateur** : sa valeur de filtre est son propre identifiant.
  - Menus des pastilles : il vient après les 4 familles, dans un groupe sans titre.
  - Feuilles globales : il vient après les 16 valeurs.
  - Il est lu avec les dimensions déjà lues, sans requête de plus. Seuls les matériels actifs sont proposés, comme les zones.
- **CORE_MOBILITY** : la vignette Gainage · Mobilité est désactivée parce que `CORE_MOBILITY` n'est pas un format de mouvement.
  - Il ne figure pas dans `FORMAT_MODEL_KEYS`, et `catalogueFormatOfVignette` renvoie donc `null`.
  - La décision D-25 (arbitrages Composition / Formats du 30/10/2026) a retiré « Gainage · Mobilité » des départs rapides actifs. La clé reste lisible comme origine d'anciennes séances, mais aucun mouvement ne peut porter ce format.
  - Rien n'est changé.
- **HIIT** : `assets/formats/` contient 12 vignettes carrées, et aucune pour HIIT. La carte HIIT de la fenêtre Formats est un autre dessin (éclairs, Figma `13283:26093`), pas une vignette carrée.
  - La seule règle existante pour un format sans vignette dédiée est la puce au texte de la couleur du format (livraison précédente, déjà « À clarifier »).
  - La puce est donc conservée, et le point est mis dans À clarifier.
- **Stretching** : il est rattaché à Postural & Dos dans les menus, les filtres et les spécialités calculées des séances.
  - Le libellé brut « Stretching » reste affiché par la ligne « Spécialité » de la fiche Mouvement (libellés importés bruts, comme « HYROX » ou « CrossFit »).
  - Il reste aussi dans la liste des spécialités du filtre par routine de l'Agenda (noms bruts, `bb9598d8e`).
  - Ces deux écrans ne sont pas modifiés : hors demande. Voir À clarifier.
- **Contribution propre** : une option cochée compte les éléments qui la portent, avec la recherche, le Statut et les autres dimensions appliqués. Les autres options cochées de sa dimension ne comptent pas.
  - Le même calcul sert aux deux catalogues : `movementOptionCounts` et `sessionOptionCounts`.
  - L'ancienne lecture est annotée comme remplacée.
- **Échec préexistant** : `migration041.hiit` attend la version 76. Il ne vient pas de cette mission et n'a pas été corrigé.
  - [« `SqliteBodyZoneRepository`, `targetSchema`, `preservation.story11.pre6` et `preservation.story14` : échecs préexistants » — remplacé le 27/12/2026. Ce n'était pas un défaut : la 078 (arbitrage C de Hermann) a voulu les 13 zones. Leurs attentes sont mises à jour, voir Compléments.]
- **Patch D-724 de la livraison précédente** : la copie du fichier dans le worktree est convertie en CRLF (`core.autocrlf=true`), et `git apply` la refuse alors. Le contrôle doit utiliser le blob committé (`git show HEAD:<patch>`).

## Classe et documentation

**Classe B** : évolution validée par les décisions explicites de Hermann du 27/12/2026. La source normative n'est pas sur cette branche. Le patch est donc **préparé, non appliqué** : `_bmad-output/FILTRES-REFERENTIELS-RECETTE/integration-documentaire-registre.patch`.

- **Registre, ch. 07, D-724** :
  - B (« 14 ») et A (« Stretching (À clarifier) ») sont annotés comme remplacés ;
  - ajout des « Compléments de recette » : Matériel 16 (liste textuelle, fusions, déductions à confirmer, matériels créés), pastille « Sans spécialité », Stretching → Postural & Dos, vignette HIIT, Contribution propre.
- **DSF filtres** :
  - § 3 : chiffre d'une option déjà choisie ;
  - § 5 : Matériel 16 ; l'ancienne liste des 14 est annotée comme remplacée ;
  - § 8 : vignette HIIT.
- **DSF carte § 1** : pastille « Sans spécialité ». « Pas de pastille si aucune spécialité n'est calculable » est annoté comme remplacé.
- **Vérification** :
  - index temporaire lu depuis `origin/feat/composition-formats-rail-20261221` (`e0c85ab33`) ;
  - application du patch D-724 (blob committé) ;
  - puis `git apply --cached --check` du nouveau patch : **OK**.
- Numérotation : le commit `0d3dcb741` (perf calendrier) cite aussi « D-724 ». Collision levée : le patch du calendrier est renuméroté en D-725 (voir Compléments).

## Tests et résultats

- `npx jest --maxWorkers=2` sur :
  - `src/infrastructure/database` ;
  - les suites de migration des programmes ;
  - `CatalogueScreen*` et `SessionCatalogueCard` ;
  - `sessionCatalogue*` et `SessionFilterSheet*` ;
  - `movementCatalogue*`, `MovementCatalogueList*` et `MovementFilterSheet*` ;
  - `src/features/catalogue` et `src/domain/catalogue`.

  Résultat au premier commit : 1221 tests réussis, 7 échecs, 3 ignorés. Après les compléments, il ne reste qu'un échec, `migration041.hiit`, qui existait déjà (voir Constats).
- Nouvelle suite, `migration079.materiel.test.ts` (4 tests) :
  - fusions et rattachements conservés, sans doublon ;
  - valeurs fusionnées retirées, et `foreign_key_check` vide ;
  - libellés exacts des 16 ;
  - matériel utilisateur « Anneaux » conservé ;
  - migration rejouée sans effet.
- Suites complétées :
  - `sessionSpecialties.d722` : 16 libellés exacts, fusions, déductions, matériel utilisateur hors famille, Stretching → Postural & Dos ;
  - `movementCatalogueView.d722` :
    - Chaise va vers banc ;
    - le matériel utilisateur garde sa valeur ;
    - menu Matériel (4 familles puis « Anneaux ») ;
    - Contribution propre : cuisses 2, pectoraux 1, dos non coché 3 ; avec Spécialité, cuisses 1 ;
  - `sessionCatalogueFilters.d723` : Contribution propre (TABATA 2, FREE 1, AMRAP non coché 3 ; avec Matériel, TABATA 1) ;
  - `SessionCatalogueCard` : pastille « Sans spécialité » et son appui ;
  - `CatalogueScreen.cat1` :
    - pastille « Sans spécialité » ;
    - son appui ouvre le menu, sans « Recalculer » ;
    - le choix de Yoga enregistre `["yoga"]` (figées) ;
    - chiffres des options cochées et non cochées du menu Format ;
  - `SqliteEquipmentRepository` (version 78 figée, version 79) et `migration078.filtres` (testée jusqu'à 78).
- Suites mises à jour : version 78 → 79 dans les suites de migration.
- `npx tsc --noEmit -p .` : 0 erreur.
- ESLint sur les fichiers modifiés et créés : 0 erreur.
- `rc.js` : tous les composants sont compilés (`CatalogueScreen`, `SessionCatalogueCard`, `SpecialtyPill`, `SessionFilterSheet`, `MovementFilterSheet`, `FilterSheetRoute`, `useMovementDimensions`).
- Aucun navigateur ni test visuel.

## À clarifier

1. **Rameur, SkiErg → Ergomètre ; Aucun → Poids du corps** : ce sont des déductions de la liste. Hermann doit les confirmer.
2. **Vignette HIIT** : la décision est prise (« un vignette »), mais l'application n'a aucune vignette carrée HIIT. Il faut fournir l'image, ou l'extraire de Figma. D'ici là, la puce au texte de la couleur du format est conservée.
3. **Stretching**, encore affiché brut dans deux écrans :
   - la ligne « Spécialité » de la fiche Mouvement ;
   - le filtre par routine de l'Agenda.

   Faut-il les aligner sur les 18 spécialités ? La question vaut aussi pour HYROX et CrossFit, qui sont affichés bruts de la même façon.
4. **Option « Sans spécialité » dans le filtre Spécialité** : elle n'est pas codée, puisqu'aucune nouvelle règle de filtre n'était demandée. Faut-il la proposer ?

## Vérifications sur iPhone

- La migration 079 sur la base réelle :
  - « Chaise » disparaît ;
  - ses mouvements portent « Chaise / Banc / Mur » ;
  - « Traîneau (Sled) » est présent ;
  - les libellés sont exacts.
- Le menu Matériel : 4 familles, puis les matériels créés par l'utilisateur, sans titre.
- Les feuilles globales : Matériel, avec les matériels créés à la fin.
- Une carte sans spécialité : pastille « Sans spécialité ». Son appui ouvre le menu ; un choix fige les spécialités et fait apparaître « Recalculer ».
- Les chiffres d'une option cochée, puis d'une option non cochée.
- Un mouvement importé Stretching apparaît sous Postural & Dos.

## Fichiers modifiés

- Créés :
  - `src/infrastructure/database/migrations/migration079.ts` ;
  - `src/infrastructure/database/__tests__/migration079.materiel.test.ts` ;
  - `_bmad-output/FILTRES-REFERENTIELS-RECETTE/integration-documentaire-registre.patch` ;
  - ce rapport.
- Modifiés :
  - `src/domain/catalogue/dimensionReferentials.ts` ;
  - `migration078.ts` (copie figée), `migrateDatabase.ts`, `constants.ts` (version 79) ;
  - `movementDimensionData.ts`, `useMovementDimensions.ts`, `movementCatalogueView.ts` (type et chiffres) ;
  - `sessionCatalogueContext.ts` (chiffres) ;
  - `catalogueDimensionMenus.ts` ;
  - `filterSheetRelay.ts`, `FilterSheetRoute.tsx`, `MovementFilterSheet.tsx`, `SessionFilterSheet.tsx` ;
  - `CatalogueScreen.tsx`, `SessionCatalogueCard.tsx` ;
  - i18n `fr.ts` et `enCore.ts` ;
  - les tests cités.

## Commit final et état Git

Le commit unique de cette branche est communiqué dans le compte rendu. Aucun push.

## Compléments (second commit, demande du coordinateur, 27/12/2026)

1. **Zones attendues : 13.** `SqliteBodyZoneRepository`, `targetSchema`, `preservation.story11.pre6` et `preservation.story14` attendaient encore 10 zones. La 078 en a voulu 13 (décision de Hermann, choix C : « ajoute Pectoraux, Abdos / Core et Fessier […] sans perte des zones existantes ni de leurs rattachements »).
   - `SqliteBodyZoneRepository` : les attentes portent sur 10 + 3 zones (`BODY_ZONES` + `ADDED_BODY_ZONES`).
   - `targetSchema` : le compte est de 13, et l'idempotence reste vérifiée.
   - `preservation.story11.pre6` et `preservation.story14` : les zones d'avant (personnelle comprise) sont toujours comparées à l'identique, donc aucune perte. Les 3 zones ajoutées sont vérifiées à part.
   - `migration041.hiit` n'est pas touché.
2. **Collision D-724 levée.** Le patch du chantier perf calendrier est renuméroté en **D-725**, avec l'annotation « [D-724 → D-725 : collision de numéro, 27/12] ». Son rapport est mis à jour, et l'historique Git n'est pas réécrit.
   - Le patch d'origine (cible `origin/docs/programmes-paliers-reconciliation-20261210`) passe `git apply --cached --check` : OK.
   - Les deux branches documentaires ont divergé : sur `origin/feat/composition-formats-rail-20261221`, après D-724 et le patch de cette mission, le contexte d'origine (D-720) n'existe pas.
   - Une variante est donc préparée : `_bmad-output/PERF-CALENDRIER-AFFICHAGE-IMMEDIAT/integration-documentaire-registre.apres-D724-filtres.patch` (entrée D-725 en fin de registre). Elle a été vérifiée sur un index temporaire, après D-724 puis le patch FILTRES-REFERENTIELS-RECETTE : OK.

Tests : les 4 suites passent avec `--maxWorkers=2` (46 tests).
