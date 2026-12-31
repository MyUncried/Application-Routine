# 2026-12-31 — COULEURS-FAMILLES-SPECIALITES

- Mission : couleurs des familles de spécialités (D-732), développement.
- Branche de départ : `integration/fortime-programmes-20261211`, commit `188268689bc160a005c32c9798734c4d0f09365e` ; branche de travail `feat/couleurs-familles-specialites` (worktree latéral).
- Périmètre demandé : points 1 à 4 de la demande (voir `_bmad-output/COULEURS-FAMILLES-SPECIALITES/spec.md`).
- Périmètre traité : module + test ; pastille de la carte ; pastille ronde devant les titres de famille (menu Spécialité du catalogue des Séances, onglet Routines, feuille Spécialités de la fiche mouvement).
- Constats : la feuille Filtres n'a pas de titres de famille dans la section Spécialité (non modifiée).
- Preuves / tests : tsc propre ; eslint propre ; jest (suites specialtyFamilyColors, carte, menus, journal, sélecteurs, feuille de filtres) 100/100. Aucun test de rendu ajouté (présentation validée par Hermann).
- Hypothèses non démontrées : rendu sur iPhone non vu.
- Modifications : `src/domain/catalogue/specialtyFamilyColors.ts` (nouveau), `src/domain/catalogue/__tests__/specialtyFamilyColors.test.ts` (nouveau), `src/shared/ui/CatalogueDimensionFilters.tsx`, `src/features/catalogue/catalogueDimensionMenus.ts`, `src/features/planning/journalFilters.ts`, `src/features/reference-data/ReferentialPickerSource.ts`, `src/features/reference-data/BodyZonePickerModal.tsx`, `src/features/reference-data/SpecialtyPickerModal.tsx`, `src/features/sessions/SessionCatalogueCard.tsx`, spec du lot, ce rapport.
- Hors périmètre : feuille Filtres (pas de titres de famille), Agenda/Historique, catalogue des Mouvements.
- À vérifier sur appareil : cartes Musculation, Cross-training, Yoga, Course à pied / Trail ; fenêtre du filtre Spécialité.
- Cahier : aucune ligne (présentation).
- Doc-sync : classe B ; complément D-732 préparé, non appliqué.
- Commit final et état Git : voir le compte rendu (commit de livraison contenant ce rapport, branche d'intégration poussée).

## Complément 1 — feuille Filtres, Agenda, Historique, Mouvements (31/12/2026)

- Demande : deux « Oui » de Hermann (titres de famille dans la feuille Filtres ; pastille dans le filtre par routine et le menu Spécialité des Mouvements).
- Modifications : `SessionFilterSheet.tsx` (section Spécialité groupée, `GroupTitle` partagé), `CatalogueDimensionFilters.tsx` (`GroupTitle` exporté), `catalogueDimensionMenus.ts` (`familyDot` dans `movementDimensionMenu` et `routineDimensionMenu`), test `RoutineFilterSheet.filtres2612` ajusté (titres de famille ignorés).
- Tests : suites touchées vertes sauf `movementCatalogueView.d722` (préexistant). Aucun test de rendu ajouté. Cahier : aucune ligne (présentation). Doc-sync classe B, complément D-732 préparé, non appliqué.
