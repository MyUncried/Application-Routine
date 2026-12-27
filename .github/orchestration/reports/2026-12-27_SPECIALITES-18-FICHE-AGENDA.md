# 2026-12-27 — SPECIALITES-18-FICHE-AGENDA (18 spécialités dans la fiche Mouvement et le filtre par routine ; Format sans vignette)

## Objectif

Appliquer trois décisions de Hermann du 27/12/2026.

1. Question posée : « Faut-il afficher les 18 spécialités dans la ligne Spécialité de la fiche Mouvement et dans le filtre par routine de l'Agenda ? Aujourd'hui, ces deux endroits montrent encore "Stretching", "HYROX" et "CrossFit". » Réponse de Hermann : « Oui ».
2. Confirmation des rattachements du matériel : Rameur et SkiErg → Ergomètre, Aucun → Poids du corps. Rien n'est à coder : ces rattachements existent déjà à la lecture (`EQUIPMENT_ALIASES`, livraison FILTRES-REFERENTIELS-RECETTE). Ils sont consignés comme confirmés dans le patch documentaire.
3. Décision transmise par le coordinateur : « dans la feuille de filtre il ne faut pas de vignette pour les formats, uniquement leur titre dans la pastille avec leur couleur ». Elle remplace « Format (grille de vignettes conservée) » du DSF filtres § 8.

## Branche et commit de départ

- Branche : `fix/specialites-18-fiche-agenda`, dans le worktree `C:\Dev\KODJO-SPEC18`.
- Départ : `origin/integration/fortime-programmes-20261211` = `d24b93e57`.
- Source normative, en lecture seule : `origin/feat/composition-formats-rail-20261221` = `e0c85ab33`.

## Périmètre demandé / traité

| Élément | Traité |
|---|---|
| Fiche Mouvement, ligne « Spécialité » : libellés des 18 par la table de correspondance ; une valeur sans correspondance reste telle quelle | Oui. La conversion est faite à l'affichage, dans `ActivityEditorForm`. Elle vaut donc pour la fiche du catalogue (`MovementScreen`) et pour la fiche ouverte depuis la Composition (`ExerciseSheet`), qui rendent la même ligne. |
| Filtre par routine de l'Agenda : section Spécialité avec les 18, présentées comme dans les catalogues ; filtrage par la même correspondance | Oui (`SessionFilterSheet` en mode `routines`, `RoutineFilterSheet`, `matchesRoutineFilterCriteria` inchangé) |
| Une seule source pour les 18 et la correspondance | Déjà le cas : `dimensionReferentials.ts` est la seule définition. Deux petites fonctions y sont ajoutées (`specialtyIdsOfImported`, `specialtyDisplayLabels`) ; `movementDimensionData` réutilise la première, sans changer son comportement. |
| Feuille globale des Séances : Format sans vignette ; 11 formats et Libre, HIIT compris, en puces au titre de la couleur du format ; puce HIIT à part retirée | Oui |
| Rameur, SkiErg → Ergomètre ; Aucun → Poids du corps | Rien à coder. La confirmation est notée dans le patch documentaire. |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** (vérifié par le diff et les suites existantes) :
  - fiche Mouvement : disposition, édition et autres lignes. Seul le texte affiché de la ligne Spécialité change ;
  - filtre par routine : Catégories, Zones, Programmes, Format en pastilles, Familles gestuelles, Matériel, ordre des sections, bouton, recherche, critère Programme ;
  - `matchesRoutineFilterCriteria` : rien n'est changé. Seules les clés de spécialité qu'il reçoit changent ;
  - feuille globale des Séances : Statut, Spécialité, Catégories, Zones, Matériel, pied ;
  - feuille du Journal (sans `catalogue` ni `routines`) : grille des vignettes inchangée ;
  - menus des pastilles, couleurs des formats, cartes, départs rapides.
- **CHANGE** :
  - texte de la ligne Spécialité ;
  - valeurs et clés de la section Spécialité du filtre par routine ;
  - section Format de la feuille globale des Séances.
- **FORBIDDEN** (respecté) :
  - aucun second référentiel, aucune seconde table ;
  - aucune nouvelle logique de filtrage ;
  - aucune fusion, aucun push, aucune écriture dans l'intégration ni dans les sources normatives ;
  - aucun navigateur.

## Analyse historique (commits concernés)

- `9aff07dd2` : nouvelle fiche Mouvement. Elle introduit la ligne `movement-row-specialty`, qui affiche les libellés bruts des fiches importées.
- `bb9598d8e` (26/12) : filtre par routine de l'Agenda. La spécialité, la famille gestuelle et le matériel y sont des valeurs brutes des fiches importées (clé `catalogueId` + `id`). `b6616ba41` y ajoute le critère Programmes.
- `ba9d66cfd` (27/12, D-722 / D-723) :
  - référentiel des 18 et correspondance (arbitrage A) ;
  - feuille globale des Séances avec la grille des vignettes (arbitrage D) et HIIT en puce à part.
- `e1238ea1c` (27/12, FILTRES-REFERENTIELS-RECETTE) :
  - Stretching → Postural & Dos ;
  - vignette HIIT décidée (« un vignette ») mais non codée, faute de ressource ;
  - les deux écrans de cette mission sont signalés « À clarifier ». Ce point est levé par le « Oui » de Hermann.
- Échec préexistant `MovementScreen.b2` › « Matériel (24/12/2026) … » : le test cherche « Tapis », que la migration 079 a renommé « Tapis / Sol ». Il échoue aussi sur `d24b93e57`, vérifié dans un worktree temporaire, depuis supprimé. Ce test n'est pas touché, car il est hors périmètre.
- Échec préexistant `migration041.hiit` : non corrigé, comme demandé.

## Constats

- **Données réelles** : le catalogue pilote ne porte que 6 spécialités : « Rééducation / kinésithérapie », « CrossFit », « HYROX », « Pilates », « Yoga » et « Stretching ». Toutes ont une correspondance, donc **aucune valeur affichée telle quelle aujourd'hui**. Le cas sans correspondance est couvert par un test (« Mobilité douce »).
- **Fiche, doublons** : deux spécialités importées peuvent avoir la même cible, par exemple « Stretching » et « Postural & Dos ». Elles ne sont alors affichées qu'une fois.
- **Filtre par routine** :
  - les 18 sont toujours proposées. La section n'est plus masquée quand aucune fiche importée n'est installée, puisque le référentiel est fixe ;
  - comme dans les catalogues, une spécialité importée sans correspondance est ignorée par le filtre ;
  - le critère reste « un mouvement d'une séance porte la spécialité ». Il ne s'appuie pas sur les spécialités calculées ou figées de la séance (`specialtyIds`), qui forment un autre critère, celui de la feuille du catalogue.
- **« Présentées comme dans les catalogues »** : la section Spécialité est la même que celle de la feuille globale des catalogues. C'est un composant partagé dans `SessionFilterSheet`. Les 18 y sont des puces à plat, dans l'ordre des 4 familles, sans titre de famille. Les titres de famille n'existent que dans les menus de pastille.
- **Format** :
  - les puces sont des `FilterChip`, avec `labelColor = catalogueFormatColor(format)` et le titre `movementFormatLabel`. C'est le même composant et la même règle de couleur que le menu de la pastille Format, et la liste vient de `CATALOGUE_FORMATS` ;
  - comme les autres sections de cette feuille, les puces n'ont pas de chiffre et pas de puce à 0 : la feuille globale ne montre aucun chiffre, seulement le total du pied ;
  - la sélection porte sur `movementFormats`, comme avant, et cet état est partagé avec la pastille ;
  - Gainage · Mobilité, qui n'est pas un format de mouvement, n'apparaît plus.

## Classe et documentation

**Classe B** : évolution validée par les décisions explicites de Hermann du 27/12/2026. La source normative n'est pas sur cette branche. Le patch est donc **préparé, non appliqué** : `_bmad-output/SPECIALITES-18-FICHE-AGENDA/integration-documentaire-registre.patch`.

- **Registre, ch. 07, D-724** :
  - matériel : « à confirmer par Hermann » est annoté « levé » ;
  - Format HIIT (« un vignette ») est annoté comme remplacé ;
  - ajout de « Compléments du 27/12/2026 » : 18 spécialités dans la fiche et le filtre par routine, confirmation des rattachements du matériel, Format sans vignette.
- **DSF filtres § 8** : « Format (grille de vignettes conservée ; HIIT y a sa vignette…) » est annoté comme remplacé par les puces au titre de la couleur du format.
- **Vérification** :
  - index temporaire lu depuis `e0c85ab33` ;
  - application des blobs committés du patch D-724 (FILTRES-CATALOGUES-PASTILLES), puis de celui de FILTRES-REFERENTIELS-RECETTE ;
  - puis `git apply --cached --check` du nouveau patch, lu depuis son blob indexé : **OK**.

## Tests et résultats

- `npx jest --maxWorkers=2` sur :
  - `MovementScreen.b2.integration`, `ActivityEditorForm` et `ExerciseSheet` ;
  - `RoutineFilterSheet*` et `ProgramAttachSheet` ;
  - `SessionFilterSheet*` et `CatalogueScreen*` ;
  - `src/domain/catalogue`, `movementCatalogueView*` et `src/features/catalogue`.

  Résultat : 36 suites, 510 tests, 509 réussis, et 1 échec préexistant (`MovementScreen.b2` › Matériel « Tapis », voir ci-dessus).
- Tests ajoutés ou mis à jour :
  - `MovementScreen.b2` : la ligne Spécialité affiche « Cross-training, Hyrox, Postural & Dos, Mobilité douce » pour CrossFit, HYROX, Stretching et une valeur inconnue. Aucun libellé brut ne reste ;
  - `sessionSpecialties.d722` : `specialtyDisplayLabels` (correspondance, doublons, valeur inconnue) et `specialtyIdsOfImported` ;
  - `RoutineFilterSheet.filtres2612` :
    - la section propose les 18, dans l'ordre du référentiel ;
    - CrossFit est trouvé sous Cross-training, HYROX sous Hyrox, Stretching sous Postural & Dos ;
    - une valeur inconnue est ignorée ;
    - ✓ transmet `kinesitherapie` et le libellé « Kinésithérapie ». Les tests existants sont adaptés aux clés des 18 ;
  - `SessionFilterSheet.e6` (feuille globale) :
    - les 12 puces suivent l'ordre de `CATALOGUE_FORMATS`, HIIT compris, une seule fois ;
    - aucune image dans la section hors chevron du titre ;
    - texte à la couleur `catalogueFormatColor` ;
    - HIIT choisi met le pied à jour (2 → 1) et ✓ transmet `movementFormats = [HIIT]` ;
  - le test existant de la grille du Journal (12 vignettes) passe, sans changement.
- `npx tsc --noEmit -p .` : 0 erreur.
- ESLint sur les fichiers modifiés : 0 erreur. Il reste 1 avertissement préexistant (import inutilisé, ligne 23 de `MovementScreen.b2`, non touché).
- `rc.js` :
  - `SessionFilterSheet` et `Section` sont compilés ;
  - `RoutineFilterSheet` et `ActivityEditorForm` sont sautés à l'identique sur la base (règle ESLint désactivée, accès à une ref pendant le rendu) : rien de nouveau.
- Aucun navigateur ni test visuel.

## À clarifier

1. **Vignettes de format hors feuille globale** : deux autres feuilles en montrent encore. Elles ne sont pas changées, comme demandé :
   - la feuille des filtres du **Journal / Historique de l'Agenda** (`JournalScreen`), en grille de 12 vignettes ;
   - celle de la **sélection de la Planification** (`PlanningSelection`), qui ouvre la même feuille sans `catalogue` ni `routines`.

   Le filtre par routine de l'Agenda, lui, est déjà en pastilles (26/12) : un point de la couleur du format, et non un texte coloré.
2. **Titres de famille des 18** dans le filtre par routine : la présentation suit les feuilles globales des catalogues, en puces à plat dans l'ordre des familles, sans titre. Si Hermann veut les titres des 4 familles, comme dans les menus, il faut le préciser.

## Vérifications sur iPhone

- La fiche d'un mouvement importé CrossFit affiche « Cross-training » ; HYROX « Hyrox » ; Stretching « Postural & Dos ».
- Le filtre par routine de l'Agenda : section Spécialité avec les 18 ; choisir Cross-training retient une routine dont une séance contient un mouvement CrossFit.
- La feuille de filtres du catalogue des Séances : Format en puces à texte coloré, HIIT compris, sans vignette ; un choix met à jour le total du pied et la pastille Format.

## Fichiers modifiés

- Code :
  - `src/domain/catalogue/dimensionReferentials.ts` ;
  - `src/features/activities/ActivityEditorForm.tsx` ;
  - `src/features/catalogue/movementDimensionData.ts` ;
  - `src/features/planning/RoutineFilterSheet.tsx` ;
  - `src/features/sessions/SessionFilterSheet.tsx` ;
  - `src/features/sessions/sessionCatalogueFilters.ts` (commentaires).
- Tests :
  - `sessionSpecialties.d722.test.ts` ;
  - `MovementScreen.b2.integration.test.tsx` ;
  - `RoutineFilterSheet.filtres2612.test.tsx` ;
  - `SessionFilterSheet.e6.test.tsx`.
- Documentation préparée : `_bmad-output/SPECIALITES-18-FICHE-AGENDA/integration-documentaire-registre.patch`.
- Ce rapport.

## Commit final et état Git

Le commit unique de la branche est communiqué dans le compte rendu. Aucun push.
