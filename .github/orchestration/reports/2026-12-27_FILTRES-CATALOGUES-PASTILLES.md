# 2026-12-27 — FILTRES-CATALOGUES-PASTILLES (D-722 / D-723 ; D-724 préparé)

## Objectif

Mettre en œuvre les filtres des catalogues en pastilles (D-722) et la révision de la carte de séance du catalogue (D-723), selon la demande de Hermann du 27/12/2026 : « PRINCIPE : la logique de filtrage existe déjà. Tu la vérifies, tu la réutilises, tu la complètes ; tu ne la réécris pas et tu ne crées rien en parallèle. » Arbitrages A à E du 27/12/2026 et confirmation de Hermann du 27/12/2026 : « Définition retenue : la feuille globale des Séances porte toutes les familles avec leurs valeurs, soit Statut, Spécialité, Catégories, Zones, Format et Matériel. Le Statut n'est pas une pastille. »

## Branche et commit de départ

- Branche : `feat/filtres-catalogues-pastilles` (worktree `C:\Dev\KODJO-FILTRES`).
- Départ : `origin/integration/fortime-programmes-20261211` = `cc1845089`.
- Sources normatives (lecture seule) : `origin/feat/composition-formats-rail-20261221` = `e0c85ab33` (DSF filtres, DSF carte, prompt, registre ch. 07). Figma `G6RY5Ebhgwb4AHIOYDwwvg` (lecture seule).

## Périmètre demandé / traité

| Élément | Traité |
|---|---|
| OU dans une dimension, ET entre dimensions, sans contrôle ET/OU | Oui. Les filtres existants `matchesMovementFilters` et `matchesSessionFilters` ont été complétés (Spécialité, Famille gestuelle, Matériel, Format des mouvements). Le critère de format des mouvements du filtre par routine (`matchesMovementFormats`) est réutilisé. |
| Mouvements : Catégorie, Zones, Famille gestuelle (si zone), Spécialité, Matériel | Oui. Retirer une zone retire ses familles (`prunedGesturalFamilies`). |
| Séances : Spécialité, Catégorie, Zones, Format, Matériel | Oui |
| Chiffres des puces, puce à 0 grisée et décochable si choisie, compteur et placeholder = total | Oui |
| Effacement : croix de pastille, bouton rond, « Effacer (N) » | Oui |
| Spécialités de séance : calcul à la lecture, principale, figement, Recalculer, sélection vidée | Oui, avec la migration 078 (`sessions.specialty_ids_json`, nullable) |
| Référentiels : 18 spécialités en 4 familles, 14 matériels en 4 familles, Formats 11 + Libre | Oui. Zones : Pectoraux, Abdos / Core, Fessier ajoutées (C). |
| Ligne 1 Mouvements (recherche, tri, bascule 78×34) / Séances (recherche, tri) | Oui |
| Ligne 2 (bouton rond puis pastilles qui défilent derrière) ; retrait de « Tous », « Familles », « Toutes (N) » et des étiquettes | Oui |
| Menus ancrés non modaux (appui extérieur = valider), pied « N … correspondants » + « Effacer (N) » | Oui |
| Menu Format en couleur du format ; menu des spécialités de séance sans chiffres, « Recalculer » si figées | Oui |
| Feuilles globales (Séances : Statut, Spécialité, Catégories, Zones, Format en vignettes, Matériel, sans Étiquettes ; Mouvements : + Spécialité, Matériel) ; pied fixe total + Réinitialiser | Oui (feuilles du catalogue uniquement ; les feuilles hors catalogue sont inchangées) |
| Carte : photos 64, noms 12/16 gris, « zones • matériel », capsule durée sur Démarrer, couleurs des formats, pastille Spécialité, marges 12/8 | Oui |
| Carte repliée 72 (durée sortie de la ligne 2) | **Non traité** (voir À clarifier) |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** (vérifié inchangé par le diff) : fiche Mouvement ; tri ; mosaïque et grille ; glissé des cartes (variante, piles) ; feuilles de filtres hors catalogue (Agenda / Composition : `catalogue` absent → sections et pied d'origine) ; filtre par routine de l'Agenda (même critère de format, réutilisé) ; fondus (`FadeView`, durées `motion.ts`) ; migrations 001..077.
- **CHANGE** : zone de contexte des deux catalogues, menus de pastille, feuilles globales en mode catalogue, carte de séance du catalogue, référentiels (migration 078).
- **FORBIDDEN** (respecté) : aucun contrôle ET/OU, aucune nouvelle logique de filtrage parallèle, aucune fusion ni push, aucune écriture dans l'intégration ou dans les sources normatives, aucun navigateur.

## Analyse historique (commits liés)

- Filtres des Mouvements : `5cadfcd92`, `58a2c1697` et `e98f43419` (PRE-8 B.5 à B.10, 27/10/2026) établissent `visibleMovementItems` (OU dans un groupe, ET entre groupes ; Q1 à Q5). Cette logique est conservée telle quelle et complétée (paramètre `dimensions` optionnel, avec valeur par défaut neutre).
- Filtres des Séances : `255cddb27` (E.4) puis `bb9598d8e` et `b6616ba41` (Agenda, 26/12 : spécialité, famille gestuelle, matériel, format en pastilles pour le filtre par routine). Le critère de format des mouvements a été extrait en `matchesMovementFormats` et réutilisé par les deux filtres. Le filtre par routine garde ses clés de classification (non réaligné : hors demande).
- Zone de contexte et carte : `013f6f21e`, `23cc6055b`, `9f610d859` et `dab4be155` (24 et 25/12, étiquettes de format et pastilles de contexte) ; `0e8586408`, `6873b0d77`, `0296ffcde`, `69d668525` et `5e6b6c312` (27/12 : performance, virtualisation, fondus). Les lectures gardées (`databaseWriteVersion`) sont reprises pour les dimensions. La virtualisation et les fondus sont inchangés.
- DSF carte § 2 : la formulation contraire (« reste dans la modale de filtres globaux, qui ne porte plus que les dimensions absentes des pastilles ») a été introduite par `b0d77317c`. Elle a été remplacée sans annotation par `e0c85ab33`. Le patch préparé rétablit le texte d'origine en annotation « remplacé ».
- Échec préexistant : `migration041.hiit.test.ts` attend `user_version` 76, alors que la base est déjà en 77 (`cc1845089`). Il échoue déjà sur la base, il n'est pas causé par cette mission et n'a pas été corrigé (hors périmètre).

## Classe et documentation

**Classe B** : évolution validée par les arbitrages A à E et par la confirmation de Hermann. La source normative est absente de la branche (registre et DSF sur `feat/composition-formats-rail-20261221`). Le patch est **préparé, non appliqué** : `_bmad-output/FILTRES-CATALOGUES-PASTILLES/integration-documentaire-registre.patch`. Il a été vérifié par `git apply --cached --check` sur un index temporaire lu depuis `e0c85ab33` : OK.

- Il ajoute **D-724** (numéro pris à la suite de D-723) : arbitrages A à E, colonne figée et confirmation de la feuille globale.
- Il annote comme remplacés :
  - DSF carte § 2 (formulation d'origine `b0d77317c`) ;
  - DSF carte § 3 et D-723 (« cinq formats » → 11 + Libre, arbitrage D) ;
  - D-723 (« reste dans la modale globale ») ;
  - D-722 (À clarifier « familles gestuelles », levé par E).

## Tests et résultats

- `npx jest --maxWorkers=2` sur les suites liées et les migrations : 92 suites, 630 tests. Seul `migration041.hiit` échoue (préexistant, voir ci-dessus). Les suites 014, 016 à 021 ont été adaptées (zones de 078 et colonne `specialty_ids_json` ignorées, comme les colonnes des migrations précédentes). Elles passent toutes.
- Nouvelles suites :
  - `migration078.filtres.test.ts` (5) ;
  - `sessionSpecialties.d722.test.ts` (7) ;
  - `movementCatalogueView.d722.test.ts` (7) ;
  - `sessionCatalogueFilters.d723.test.ts` (3).
  - Elles passent toutes.
- `npx tsc --noEmit -p .` : 0 erreur.
- ESLint sur les fichiers modifiés et créés : 0 erreur, 0 avertissement.
- React Compiler (`rc.js`) : tous les composants modifiés sont compilés. Le memo de `CatalogueScreen` a été retiré : il portait un résumé qui n'était plus lu. La valeur par défaut de `roundTestID` est passée dans le corps de la fonction. `FilterSheetPrimitives` garde le saut préexistant (règle ESLint désactivée, déjà présent sur la base).
- `hardcodedUserText` : échecs préexistants dans `programPerfWorld.ts` (fichier non touché).
- Aucun test visuel ni navigateur (règle du projet).

## Vérifications sur iPhone

Contrôles de comportement :

- pastilles et menus des deux catalogues ;
- chiffres des puces ;
- appui extérieur ;
- croix ;
- bouton rond ;
- Famille gestuelle qui apparaît et disparaît avec les zones ;
- feuilles globales en mode catalogue (sections et pied) ;
- pastille Spécialité de la carte, figement et Recalculer ;
- capsule de durée et Démarrer ;
- migration 078 sur une base réelle (zones ajoutées, libellés du matériel).

Le rendu reste validé par Hermann en direct.

## Fichiers modifiés

Voir le commit (`git show --stat`). Créés :

- `dimensionReferentials.ts`, `sessionSpecialties.ts` ;
- `migration078.ts` ;
- `movementDimensionData.ts`, `useMovementDimensions.ts`, `catalogueDimensionMenus.ts` ;
- `CatalogueDimensionFilters.tsx`, `catalogueFormatColors.ts` ;
- 3 SVG ;
- 4 suites de tests.

Modifiés :

- écran Catalogue, contextes, carte et liste des séances, feuilles de filtres et relais ;
- vues et filtres des catalogues ;
- dépôt et service des séances ;
- tokens, i18n ;
- `DATABASE_VERSION` 78 et suites de migrations (77 → 78).

## Commit final et état Git

Renseignés dans le compte rendu de livraison (commit de cette branche, aucun push).
