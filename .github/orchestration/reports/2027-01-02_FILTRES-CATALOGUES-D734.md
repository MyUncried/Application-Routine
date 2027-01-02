# Mission 2027-01-02 — FILTRES-CATALOGUES-D734

## Identifiant et objectif
D-734 (Hermann, 02/01/2027, classe B) : fenêtres de filtre des catalogues Mouvements et Séances — titre en question, « Effacer » par filtre, bandes par famille (Matériel, Spécialité), bouton « Voir les N … » qui ferme la fenêtre. Décision verbatim : `_bmad-output/FILTRES-CATALOGUES-D734/spec.md`.

## Branche et commit de départ
Worktree temporaire `C:\Dev\KODJO-WT-D734`, branche `tmp/filtres-d734` depuis `origin/integration/fortime-programmes-20261211` à `4f2d858e3`. Livraison sur `integration/fortime-programmes-20261211`.

## Périmètre demandé / traité
Demandé : points 1 à 5 de D-734, images Figma, doc-sync B, tests ciblés, rapport, cahier.
Traité : tout le périmètre ; fenêtre partagée `DimensionMenu` étendue par props optionnelles, utilisées seulement par les menus des pastilles des catalogues Mouvements et Séances.

## Constats
- La fenêtre `DimensionMenu` est partagée avec l'onglet Routines, l'Agenda/Historique (Filtrer par routine) et le menu des spécialités d'une carte de séance : ces usages ne passent pas les nouvelles props et restent inchangés.
- Tokens : les couleurs #F4F5F8, #EEF0FF, #566173, #1D222B n'ont pas de token ; ajouter des tokens casse la protection de `tokens.ts` (empreinte) : constantes locales commentées.
- Mesures relevées dans Figma (fenêtre `16528:31617`, 370 × 489) : marges 12, titre à 16 du haut, bandes à 14 sous le titre, 8 entre bandes, bande 346 × 64 (marge 8, image 48 r10, texte à 10), puces à 9 sous l'en-tête, 14 entre lignes, 11 en bas, bouton 346 × 44 à 14 de la dernière bande et du bas. Appliquées telles quelles.

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE (diff vide vs `4f2d858e3`) : `src/features/catalogue/catalogueDimensionMenus.ts` (valeurs, familles, comptes), `src/features/activities/FilterSheetPrimitives.tsx` (composant des puces, grisé à 0), `src/features/activities/RoutineFilterSheet.tsx`, `src/features/journal/**`. Règles de filtrage (`withMovementDimension`, `withSessionDimension`, `toggledSelection`) non modifiées ; l'« Effacer » appelle la même fonction avec un ensemble vide pour cette seule dimension. Fermeture par appui extérieur, voile, pointe, « Uniquement ces formats » : inchangés (tests e4, lignes2812, Journal verts).
- CHANGE : `CatalogueDimensionFilters.tsx` (props `clearAction`, `resultButton`, `bands`), `CatalogueScreen.tsx` (menus des pastilles), i18n, images et chevrons.
- FORBIDDEN respecté : feuille Filtres globale, autres fenêtres, rangée des pastilles.

## Écarts à Figma ou au format existant (signalés)
1. Noms des familles : ceux du référentiel (« Poids libres & Charges »…) et non ceux de la maquette (« Poids libres ») — PRESERVE valeurs.
2. Familles gestuelles et Format : pas de question fournie ; titre d'avant (« Familles gestuelles », « Formats ») au nouveau style.
3. Bouton au singulier et à zéro : « Voir 1 séance », « Voir 0 mouvement » (la maquette ne montre que le pluriel).
4. Dépliage : apparition des puces en fondu (motion.ts), hauteur animée par la transition de mise en page existante ; la maquette est statique.
5. Matériels créés par l'utilisateur (sans famille) : puces sans bande, sous les bandes.

## Preuves et tests
- `npx tsc --noEmit` : propre. ESLint des fichiers touchés : propre.
- Ciblés : `DimensionMenu.d734` 5/5 (titre en question et titres de repli ; sans choix 1re bande dépliée, « Effacer » masqué, une seule bande ; avec choix sa bande, résumé bleu, « Effacer » vide ce filtre seul, libellé du bouton mis à jour ; le bouton ferme ; cas de la bande initiale) ; `CatalogueScreen.cat1` 17/17 ; `CatalogueScreen.e4`, `RoutineFilterSheet.lignes2812`, `JournalScreen.integration` verts (45/45 avec d734).
- Large (`--maxWorkers=2`, sessions, activities, catalogue, planning, shared) : 4454 réussis, 9 échecs, 43 ignorés. Échecs hors de ce lot : tokens/PRE-4 (tokens.ts non modifié), manifeste des icônes (6 SVG antérieurs), `hardcodedUserText` (programPerfWorld.ts), `movementCatalogueView.d722` (ordre des pastilles), `ExecutionParametersSheet` (502 s, délais sous charge) ; `CatalogueLifecycle.e7` et `CompositionScreen.recette1` échouent aussi sur la base `4f2d858e3` (vérifié dans un worktree temporaire de la base, retiré).
- Aucun test de migration ni de rendu (consigne).

## Hypothèses non démontrées
Rendu sur iPhone non vu (aucun contrôle visuel, conformément aux consignes).

## Doc-sync (classe B)
- Registre (chapitre 07, branche `docs/programmes-paliers-reconciliation-20261210`) : D-734 déjà inscrite par l'autre session ; annotation datée de la formulation contraire de D-731 (« total N séances correspondantes ») préparée dans `_bmad-output/FILTRES-CATALOGUES-D734/integration-documentaire-registre.patch` — **préparée, non appliquée** (`git apply --check` sur index temporaire : OK).
- Chapitres 13 et 06 de la branche d'intégration : aucune formulation des fenêtres de pastilles ; rien à modifier.

## Éléments non corrigés / hors périmètre
- Feuille Filtres globale (bouton rond) : total « N … correspondants » conservé (hors périmètre).
- Échecs préexistants sur la base (tokens.ts non modifié, manifeste d'icônes : 6 SVG antérieurs non listés).

## Vérifications sur appareil réel
Matériel sans choix → 1re bande dépliée ; avec un choix → sa bande ; « Effacer » vide ce filtre seul ; « Voir les N » ferme et montre les résultats ; une seule bande dépliée.

## Fichiers modifiés
assets/icons/manifest.json, assets/icons/filtre-bande-chevron-deplier.svg, assets/icons/filtre-bande-chevron-replier.svg, assets/images/materiel/*.png (4), src/features/catalogue/catalogueDimensionBands.ts, src/features/sessions/CatalogueScreen.tsx, src/features/sessions/__tests__/CatalogueScreen.cat1.test.tsx, src/shared/i18n/resources/fr.ts, src/shared/i18n/resources/enCore.ts, src/shared/ui/CatalogueDimensionFilters.tsx, src/shared/ui/__tests__/DimensionMenu.d734.test.tsx, _bmad-output/FILTRES-CATALOGUES-D734/spec.md, _bmad-output/FILTRES-CATALOGUES-D734/integration-documentaire-registre.patch, ce rapport.

## Commit final et état Git
Commit de ce rapport sur `integration/fortime-programmes-20261211` (hash communiqué dans le compte rendu) ; worktree temporaire retiré après push.
