# 2026-12-31 — FILTRE-FORMAT-UNIQUEMENT

## Identifiant et objectif

Option « Uniquement ces formats » du filtre Format (catalogue des séances, feuille Filtres, onglet Routines) — demande de Hermann du 31/12/2026, registre D-731. Spécification du lot : `_bmad-output/FILTRE-FORMAT-UNIQUEMENT/spec.md`.

## Branche et commit de départ

`integration/fortime-programmes-20261211` @ `72f0e4ce1` ; travail sur `feat/filtre-format-uniquement` (worktree latéral `C:\Dev\KODJO-FILTRE-FMT`), puis fusion `--ff-only`.

## Périmètre demandé

Points 1 à 6 de la demande (menu Format, règle pure, visibilité de la ligne, pastille, total, feuille Filtres et onglet Routines, Réinitialiser). PRESERVE : couleurs et ordre des puces, autres dimensions, tri, recherche. FORBIDDEN : modale supplémentaire.

## Périmètre traité

Tout le périmètre demandé. Filtre par routine de l'Agenda non touché (non demandé).

## Constats

- Les formats cochés du catalogue des Séances et de l'onglet Routines sont un même critère (`movementFormats`) ; l'option s'y ajoute (`onlyMovementFormats`), donc l'état est partagé par construction entre menu et feuille.
- Interrupteur natif déjà utilisé dans l'application : `Switch` de React Native (UISwitch iOS), avec `switchOffColors` / `switchNudge`.
- D-731 est déjà inscrite sur la branche de documentation (`docs/programmes-paliers-reconciliation-20261210`).

## Preuves et tests

- `npx tsc --noEmit` : propre.
- `npx eslint` sur les fichiers touchés : propre.
- Nouvelle suite `src/features/sessions/__tests__/sessionCatalogueFilters.d731.test.ts` : 10 tests (règle : désactivé inchangé, Libre seul, Tabata seul, Tabata + Libre, Routines ; état : sans format pas d'activation, tout décocher désactive, autre format décoché, Réinitialiser, compteurs des puces inchangés ; libellé de pastille).
- Suites des filtres et écrans touchés (`--maxWorkers=2`) : 71/73 puis 50/50 (JournalScreen, CatalogueScreen e4/e6/cat1). Deux échecs antérieurs, sans lien avec ce lot : `movementCatalogueView.d722` (ordre des pastilles des Mouvements changé le 27/12) et `hardcodedUserText` (`programPerfWorld.ts`).
- Aucun test de rendu (consigne de Hermann).

## Hypothèses non démontrées

- Onglet Routines : une séance de la routine faite seulement des formats cochés suffit (voir À CLARIFIER de la spec).
- Séance sans mouvement : jamais retenue par le filtre Format.

## Modifications réalisées

Règle pure et état (`sessionCatalogueFilters.ts`, `sessionCatalogueContext.ts`, `journalFilters.ts`), pastille (`catalogueDimensionMenus.ts`, `CatalogueDimensionFilters.tsx`), ligne à interrupteur (`OnlyFormatsSwitchRow`, menu `DimensionMenu`, `SessionFilterSheet.tsx`), écrans (`CatalogueScreen.tsx`, `JournalScreen.tsx`), textes fr / enCore.

## Non corrigé / hors périmètre

Les deux échecs antérieurs cités ; complément de registre D-731 préparé dans la spec, non appliqué (branche de documentation).

## Vérifications sur appareil réel

Recette iPhone de Hermann (cahier, lignes 937 et suivantes) ; présentation validée par Hermann directement.

## Fichiers modifiés

- `src/features/sessions/sessionCatalogueFilters.ts`
- `src/features/sessions/sessionCatalogueContext.ts`
- `src/features/planning/journalFilters.ts`
- `src/features/catalogue/catalogueDimensionMenus.ts`
- `src/shared/ui/CatalogueDimensionFilters.tsx`
- `src/features/sessions/SessionFilterSheet.tsx`
- `src/features/sessions/CatalogueScreen.tsx`
- `src/features/planning/JournalScreen.tsx`
- `src/shared/i18n/resources/fr.ts`, `src/shared/i18n/resources/enCore.ts`
- `src/features/sessions/__tests__/sessionCatalogueFilters.d731.test.ts` (nouveau)
- `_bmad-output/FILTRE-FORMAT-UNIQUEMENT/spec.md` (nouveau), ce rapport

## Commit final et état Git

Commit de livraison unique contenant ce rapport (hash communiqué dans le compte rendu) ; intégration avancée en `--ff-only` et poussée ; arbre propre.

## Complément du 31/12/2026 — autres filtres de format et corrections de recette

- **Objectif** : « Cet interrupteur doit exister dans les autres filtres de format (routine, agenda, historique) » ; corrections « afficher l'interrupteur par défaut (non actif) », « les chiffres des pastilles doivent refléter l'activation ou pas de l'interrupteur », « le bas de l'interrupteur est légèrement tronqué » ; réponse « Oui c'est ce que je veux » (une séance de la routine suffit).
- **Départ** : `integration/fortime-programmes-20261211` @ `188268689`, worktree `C:\Dev\KODJO-FFU2`, branche `feat/filtre-format-uniquement-agenda`.
- **Traité** : modale « Filtrer par routine » (Agenda, Historique, et rattachement de routines d'un programme qui la réutilise) — menu Format et feuille Filtres ; corrections 1 à 3 partout (catalogue, Routines, Agenda, Historique).
- **Non trouvé / non traité** : aucun autre filtre Format de routine ; la feuille du catalogue ouvert depuis Planifier (`PlanningSelection`) porte une section Format mais n'est pas citée — inchangée.
- **Constats** : la règle passait déjà par `matchesRoutineFilter` ; seul l'état (option jamais posée) et l'affichage manquaient. Troncature : interrupteur dessiné 7 pt sous son cadre (`switchNudge`), ligne sans marge basse.
- **Hypothèse non démontrée** : interrupteur activé sans format coché sans effet (interprétation notée dans la spec).
- **Modifications** : `sessionCatalogueContext.ts` (`withOnlyMovementFormats` sans condition, `isOnlyMovementFormatsOn`, `optionCountFilters`), `journalFilters.ts`, `catalogueDimensionMenus.ts` (`withRoutineDimension`, `routineDimensionPills`), `RoutineFilterSheet.tsx`, `SessionFilterSheet.tsx`, `CatalogueScreen.tsx`, `JournalScreen.tsx`, `CatalogueDimensionFilters.tsx` (marge basse de la ligne), test `sessionCatalogueFilters.d731.test.ts` (16 tests), spec du lot.
- **Tests** : `tsc` propre ; d731 16/16 ; suites ciblées (planning, feuilles de filtres, catalogue, ui partagée) 992 réussis, 5 échecs préexistants identiques sans le lot (CalendarWeekScreen Historique palier, visualAssets, pre4Story11Controls, tokensSpecification ×2).
- **Documentation** : classe B ; complément 2 de D-731 préparé, non appliqué (spec).
- **À vérifier sur iPhone** : lignes du cahier 937 à 942 (versions suivantes) et 943 et suivantes.
- **Commit / état Git** : commit de livraison unique contenant ce complément, intégration avancée en `--ff-only`, poussée, worktree retiré.

## Complément — liste qui clignote au basculement de l'interrupteur (31/12/2026)

- `effectiveSessionFilters` (sessionCatalogueFilters.ts) comme clé du fondu dans CatalogueScreen, JournalScreen, RoutineFilterSheet. Classe A ; cahier inchangé. Tests : tsc propre ; 64/64 (filtres, Journal, Filtrer par routine).

## Complément 3 — feuille Filtres de Planifier (31/12/2026)

- Demande : « Oui » (interrupteur dans la feuille Filtres du catalogue ouvert depuis Planifier). Branche de départ `integration/fortime-programmes-20261211` @ e0c828295, branche de travail `feat/filtres-oui-trois`.
- Modifications : `SessionFilterSheet.tsx` (ligne affichée dans toutes les feuilles ; `selectedSessionFilterLabels` : « <format> seul » / « N formats seuls » option active).
- Tests : `sessionCatalogueFilters.d731` + nouveau cas du résumé ; tsc propre. Suites ciblées : 1 échec préexistant (`movementCatalogueView.d722`, ordre des pastilles des Mouvements changé le 27/12).
- Cahier : n° 946. Doc-sync classe B, complément 3 de D-731 préparé, non appliqué. Appareil réel : à vérifier (non vu).
