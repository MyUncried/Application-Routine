# 2026-12-28 — TABLEAU-DE-BORD-PROGRAMME

## Identifiant et objectif

Mission `TABLEAU-DE-BORD-PROGRAMME` : nouvel écran « Tableau de bord » d'un programme (Hermann, 27-28/12/2026).

Demande de Hermann (texte intégral) :

> « Tableau de bord d'un programme — nouvel écran (Hermann, 27-28/12/2026). Classe B, documentation déjà à jour : docs/DSF-TABLEAU-DE-BORD-PROGRAMME-2026-12-28.md (source normative), registre D-721 et D-722. Figma : « Programme · Suivi — Programme (proposition) », page Prototype MVP (fichier G6RY5Ebhgwb4AHIOYDwwvg, nœud 16019:30399).
>
> À faire :
> - Écran « Tableau de bord » ouvert par un appui sur la carte d'un programme du carrousel « Programmes en cours » (ProgramActiveCarousel).
> - Contenu selon la DSF §2 à §9, SANS la rangée des quatre tuiles (indicateurs non encore spécifiés) : ligne du programme avec menu natif de changement, Synthèse, Cumul à ce jour, Séances manquées (Replanifier → Planifier pré-rempli, séance liée au créneau manqué), Évolution globale, Répartition dans le temps, unité Séances / Durée commune.
> - Calculs uniquement sur les séances exécutées (définition de séance réalisée de D-717) et les séances prévues ; aucune estimation.
>
> PRESERVE : carrousel, catalogue, Planifier, Agenda et règles de rattrapage (D-540) inchangés, sauf la liaison « séance replanifiée ↔ créneau manqué » de D-721.
> FORBIDDEN : modale (sauf la feuille Planifier existante) ; orange pour autre chose que le manqué ; toute valeur estimée.
> Primitives natives : menu déroulant iOS pour le changement de programme, contrôle segmenté KODJO existant.
>
> Recette iPhone : uniquement les règles et calculs (réalisées / manquées / fin de programme, cumul par catégorie et zone, semaine en cours et variation, Replanifier puis réalisation qui fait disparaître la manquée, bascule d'unité sur les trois cartes). Pas de test de migration, pas de contrôle du rendu. »

## Branche et commit de départ

- Worktree `C:\Dev\KODJO-TDB`, branche `feat/tableau-de-bord-programme`.
- Départ : `origin/integration/fortime-programmes-20261211` @ `9d59edbce` (« Merge integration dans fix/listes-recherche-piles »).
- Rien fusionné dans l'intégration, rien poussé.

## Périmètre demandé / traité

| Demandé | Traité |
| --- | --- |
| Ouverture par appui sur la carte du carrousel « Programmes en cours » | Oui : toute la carte (onglet Actifs) ; « Gérer le plan et les phases » garde sa destination ; onglet Terminés : la carte n'ouvre rien. |
| DSF § 2 ligne du programme + menu natif | Oui : nom 13 SB + chevron, `Menu` SwiftUI d'`@expo/ui` (même procédé que `CircuitNatureMenu`), programmes en cours, courant coché ; pastille « S n / N · Phase i/p » (sans « Phase » sans phases). |
| Rangée des quatre tuiles | Exclue (demande de Hermann). |
| § 3 Synthèse | Durée et distance cumulées (distance masquée sans mesure), mini-histogramme (12 semaines au plus, semaine en cours en bleu), « … cette semaine » + variation au même jour, barre réalisées / manquées / reste, légende sans « · 0 manquée ». |
| § 4 Cumul à ce jour | Par catégorie et par zone ; Séances (« réalisées / prévues », orange si manquées, tri par manquées puis nom) ; Durée (barres proportionnelles, tri décroissant, sans orange) ; 4 lignes puis « N autres › » dépliant. |
| § 5 / D-721 Séances manquées | Carte repliable (repliée à la première ouverture, puis dernier état), lignes séparées par un filet : photo 40, nom, « N jours de retard » (orange) · durée, « Replanifier » → Planifier pré-rempli (séance, programme, sans répétition) lié au créneau ; masquée sans manquée. |
| § 6 Évolution globale | Séances : réalisé cumulé en % de N, prévu cumulé en pointillé, repère semaine en cours, écart « −N séances » ; Durée : temps cumulé, sans prévu ; bandes de phase nommées. |
| § 7 Répartition | Contrôle segmenté KODJO Catégories / Zones / Spécialités ; histogramme empilé du réalisé par semaine (séances ou minutes), colonnes alignées sur l'Évolution, mention, légende. |
| § 8 unité commune | Pastille d'unité à un segment (contrôle segmenté KODJO `inline`) sur Cumul et Évolution ; bascule des trois cartes ; Synthèse inchangée. |
| § 9 couleurs | Bleu réalisé, orange manqué seulement, gris à venir ; couleurs du référentiel pour les catégories. |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** (démontré par les suites de non-régression ci-dessous) : carrousel (cartes, « Gérer le plan et les phases »), catalogue des Programmes, Planifier (création, modification, cycles), Agenda, règles de rattrapage D-540 (`withExpiry` inchangé), « x / N » du carrousel (mêmes règles ; seule différence : D-721).
- **CHANGE** : appui sur la carte du carrousel (onglet Actifs) ; `periodDoneOf` délègue à `periodItemsOf` (règles identiques + D-721) ; nouveau paramètre `replaces` de Planifier (pas de préréglage des cycles pour une séance replanifiée) ; colonne `routines.replaces_slot_json` (migration 081) ; `SheetGradient` : couleurs facultatives (défaut inchangé) ; route d'onglet cachée `program-dashboard` (barre affichée, Suivi actif comme sur Figma).
- **FORBIDDEN** respecté : aucune modale (écran d'onglet poussé, transition standard des onglets ; seule la feuille Planifier existante s'ouvre) ; orange limité au manqué (tests) ; aucune valeur estimée (durée réalisée = début → fin enregistrés ; distance = résultats enregistrés ; durée d'une manquée affichée seulement si elle est exacte).

## Analyse historique (commits concernés)

- Carrousel et cadre « Tableau de bord & suivi » au chevron inerte : D-721 du 24/12 (carrousel), puis `9ab6c563e`, `4a9ca4022`, `293d815bd` (lectures groupées), `7e1cde69e` (affichage en un temps). Le chevron « n'ouvrait rien (tableau de bord reporté après le MVP) » : annoté remplacé.
- Décompte « x / N » : `periodDoneOf` (PlanningService), règles D-717 / D-718 ; extrait en `periodItemsOf` sans changement de règle.
- Dégradé : `SheetGradient` introduit par `20df85190` (Planifier) et repris par `c1a50849b` (Filtrer par routine) — props facultatives ajoutées, défaut intact.
- Source normative : `origin/docs/programmes-paliers-reconciliation-20261210` @ `b33f0ae1b` (« docs: DSF tableau de bord d'un programme et D-722 »).

## Migration

`migration081` : `ALTER TABLE routines ADD COLUMN replaces_slot_json TEXT NULL` (rejouable via `PRAGMA table_info`), `DATABASE_VERSION` 80 → 81 ; aucune donnée existante modifiée ; `NULL` = routine ordinaire. Assertions de version des tests passées de 80 à 81 (même patron que la migration 080). Non testée sur iPhone (consigne).

## Classe et documentation

Classe **B** (évolution validée, documentation déjà à jour : DSF du 28/12/2026, D-721, D-722 sur la branche docs). Cohérence vérifiée avec la DSF § 1 à § 9 et D-721 / D-722. Aucun patch documentaire préparé : les deux écarts relevés (ci-dessous, 🔵) opposent la DSF au FORBIDDEN de Hermann et à D-722 (« Orange réservé au manqué ») ; ils demandent un arbitrage, pas une correction documentaire unilatérale.

Collisions de numéros (non modifiées, les D-721 / D-722 de la branche docs font foi) — patchs `_bmad-output/*/integration-documentaire-registre.patch` qui réutilisent D-721 à D-730 :

- `PERF-MOUVEMENTS-VIRTUALISATION` : D-721 ; `PLANIFIER-ENTETE-DEGRADE` : D-721
- `PERF-MOUVEMENTS-AFFICHAGE-IMMEDIAT` : D-722 ; `recette-2612-supprimer-commencee` : D-722
- `FONDU-TRANSITIONS-ECRANS` : D-723 ; `FILTRES-CATALOGUES-PASTILLES` : D-724
- `PERF-CALENDRIER-AFFICHAGE-IMMEDIAT` : D-725 ; `PLANIFIER-GRILLE-CRENEAUX` : D-725
- `AFFICHAGE-EN-UN-TEMPS` : D-726 ; `REGLE-ANIMATION-LISTES` : D-728 ; `FILTRER-PAR-ROUTINE` : D-730

Le code existant cite aussi « D-721 » pour le carrousel du 24/12 et « D-722 / D-723 » pour les spécialités du 27/12 (numéros antérieurs à la branche docs) : non modifié.

## Hypothèses / interprétations (🔵)

1. 🔵 Variation de « cette semaine » en baisse : la DSF § 3 la met en orange ; FORBIDDEN et D-722 réservent l'orange au manqué → gris secondaire (hausse en vert).
2. 🔵 Écart « −N séances » de l'Évolution : orange dans la DSF § 6, mais il compte aussi des séances encore rattrapables (non manquées) → gris secondaire.
3. 🔵 Une manquée replanifiée mais pas encore réalisée reste listée (elle ne disparaît qu'une fois la séance replanifiée réalisée, D-721).
4. 🔵 Catégories, zones et spécialités prises dans la composition actuelle de la séance (catalogue), pas dans l'instantané de l'exécution.
5. 🔵 Pastille « S n / N » en semaines du lundi au dimanche (DSF § 1) : peut différer de « Semaine N sur M » du carrousel (semaines depuis le jour du début).
6. 🔵 Unité commune et état replié des manquées gardés pour la session de l'application (pas de persistance entre deux lancements).
7. 🔵 Distance affichée en système métrique (m / km) : le système du Profil n'est pas lu par cet écran.
8. 🔵 Barre de navigation : Suivi actif (Figma), l'écran étant ouvert depuis le Catalogue ; retour par le chevron.

## Tests et résultats

- `npx tsc --noEmit -p .` : PASS (aucune erreur).
- ESLint sur les fichiers modifiés : 0 erreur (2 avertissements `import/no-duplicates` préexistants dans `ProgramService.ts`).
- `rc.js` (React Compiler) : tous les composants modifiés compilés (`ProgramDashboardScreen` 14/14, carrousel, route, `_layout`, Planifier, `SheetGradient`, catalogue, fournisseur).
- Jest ciblé `--maxWorkers=2` : voir section « Résultats Jest » ci-dessous.
- Nouveaux tests :
  - `src/features/programs/__tests__/programDashboard.test.ts` (11 cas chiffrés : 3 réalisées / 1 manquée / 10 ; S2/3 ; 2 h 15, 60 min −20 % ; 2 km sans % ; cumul catégorie / zone non additif ; 20/30 % contre 40/70/100 % et −3 ; temps cumulé 75 min / 2 h 15 ; bandes ; Replanifier puis réalisation → 4 / 10, 0 manquée, carrousel identique ; aucune estimation).
  - `src/features/programs/__tests__/ProgramDashboardScreen.test.tsx` (8 cas : ouverture depuis la carte ; affichage en un temps ; synthèse ; menu natif ; Replanifier → Planifier pré-rempli ; manquée disparue après réalisation ; bascule d'unité sur les trois cartes ; orange seulement sur le manqué ; pas de rangée de tuiles).
  - `src/infrastructure/database/__tests__/migration081.replacedSlot.test.ts` (version 81, rejouable, lien relu, distances groupées).
  - `PlanningScreen.integration.test.tsx` : « Replanifier : séance et programme pré-remplis, sans répétition ; routine liée au créneau manqué ».

## Résultats Jest

Exécution `node node_modules/jest/bin/jest.js --maxWorkers=2 <195 fichiers>` : tests qui couvrent directement les fichiers modifiés (nouveaux tests, 55 fichiers aux assertions de version, toute la base de données, PlanningService / PlanningScreen, ProgramService, carrousel, CatalogueScreen, SheetGradient, parité des traductions).

- 185 suites passées, 6 en échec, 4 ignorées ; 1 621 tests passés, 7 en échec.
- Échecs, tous de la liste des échecs déjà présents sur la base : D-714 « recette 1 / 3 » (`CalendarWeekScreen.integration`), `migration041.hiit`, `ProgramCreationAbandon.integration`, `CatalogueLifecycle.e7`, `visualAssets`.
- 7ᵉ échec (`ProgramDashboardScreen`, cas « orange ») : dépendance d'ordre entre cas — l'unité commune mémorisée (DSF § 8) restait en Durée après le cas de bascule. Corrigé dans le test (retour aux Séances, et vérification que le dernier choix est gardé à la réouverture) ; relancé : 8/8 et 11/11.
- `hardcodedUserText` (déjà en échec sur la base) : aucune ligne des nouveaux fichiers après déplacement des données de test dans `src/test-utils/`.
- Cas Planifier ajouté relancé avec son groupe (`-t "PROG-CAT-01"`) : 7/7.

## À vérifier sur iPhone (règles et calculs seulement)

Voir les phrases « OK si … » du compte rendu : réalisées / manquées / fin de programme ; cumul par catégorie et zone ; semaine en cours et variation ; Replanifier puis réalisation ; bascule d'unité sur les trois cartes.

## Fichiers modifiés

- Nouveaux : `app/(tabs)/program-dashboard.tsx`, `src/features/programs/ProgramDashboardScreen.tsx`, `src/features/programs/programDashboard.ts`, `src/test-utils/programDashboardFixtures.ts`, `src/infrastructure/database/migrations/migration081.ts`, les trois fichiers de test ci-dessus, ce rapport.
- Modifiés : `app/(tabs)/_layout.tsx`, `app/planning.tsx`, `src/domain/planning/Routine.ts`, `src/features/planning/PlanningService.ts`, `src/features/planning/PlanningScreen.tsx`, `src/features/programs/ProgramActiveCarousel.tsx`, `src/features/programs/ProgramService.ts`, `src/features/sessions/CatalogueScreen.tsx`, `src/features/sessions/SessionServiceProvider.tsx`, `src/shared/ui/SheetGradient.tsx`, `src/infrastructure/database/{constants,migrateDatabase}.ts`, `src/infrastructure/database/repositories/{SqliteRoutineRepository,SqliteExecutionRepository}.ts`, `src/shared/i18n/resources/{frPrograms,enPrograms}.ts`, `PlanningScreen.integration.test.tsx`, assertions de version (80 → 81) de 55 fichiers de test.

## Commit final et état Git

Voir le compte rendu de la mission (hash du commit qui contient ce rapport) ; branche `feat/tableau-de-bord-programme`, non poussée, worktree conservé.
