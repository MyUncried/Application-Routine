# ROUTINES-PASTILLES-D725 — Onglet Routines : filtres en pastilles, comme le catalogue des Séances

## Objectif

Demande de Hermann du 29/12/2026 (classe B, registre D-725) : dans l'onglet Routines du Calendrier (`JournalScreen`), reprendre la bande de filtres du catalogue des Séances — ligne 1 recherche « Rechercher (N routines)… » et tri ; ligne 2 bouton filtre puis pastilles Statut, Programme, Spécialité, Catégorie, Zones, Format, Matériel — et retirer le sélecteur « Actives N · Terminées N ».

## Branche et commit de départ

- Worktree : `C:\Dev\KODJO-ROUTINES-PASTILLES`
- Branche : `fix/routines-pastilles-d725-20261229`, créée depuis `origin/integration/fortime-programmes-20261211` à `4d2071854`.

## Périmètre demandé / traité

| Point de la demande | Traité |
| --- | --- |
| 1. Bande du catalogue des Séances (même rangée, même panneau avec voile, pointe et compteurs, même bouton filtre, même tri) | Oui — `SessionCatalogueContextBand`, `DimensionFilterRow`, `DimensionMenu`, `DimensionPanelLayer` réutilisés ; aucun nouveau composant. |
| Ligne 1 « Rechercher (N routines)… » et tri | Oui (tri inactif, comme au catalogue). |
| Ligne 2 bouton filtre puis pastilles dans l'ordre D-725 | Oui. |
| Retrait du sélecteur « Actives N · Terminées N » | Oui. |
| 2. Statut : choix unique, avec nombres, toujours renseigné, Actives par défaut, style actif sans croix | Oui (option `clearable: false` ajoutée à la pastille partagée, défaut inchangé). |
| 3. Programme : programmes des routines affichées + « Sans programme » | Oui. |
| 4. Autres pastilles : une routine correspond dès qu'une de ses séances a la valeur ; nombres en routines | Oui. |
| 5. Bouton filtre actif seulement si un filtre autre que le Statut | Oui. |

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE (vérifié par les tests existants, tous verts) : regroupement par programme (test D-695 groupes), cartes de routine (tests cartes, déployé, glissé, tiroir), bouton flottant (test « zone de contexte »), onglets (même test : onglets Routines / Agenda), recherche (test recherche), suppression / Terminer (tests D-537, r21).
- CHANGE : bande de l'onglet Routines ; statut porté par la pastille Statut ; feuille globale ouverte en mode « catalogue des Séances ».
- FORBIDDEN respecté : aucun nouveau composant de filtre, aucune modale ajoutée. Le catalogue des Séances est inchangé (options nouvelles toutes facultatives, comportement par défaut identique ; tests `CatalogueScreen.cat1`, `CatalogueScreen.e6`, `SessionFilterSheet.e6`, `DimensionPanelLayer` verts).

## Modifications

- `src/shared/ui/CatalogueDimensionFilters.tsx` : `DimensionPillSpec.clearable?: boolean` — `false` : pastille active sans croix (Statut). Absent : comme avant.
- `src/features/sessions/SessionCatalogueContextBand.tsx` : prop facultative `texts` (placeholder, nombre, libellés, identifiants) pour l'onglet Routines ; absente : catalogue des Séances inchangé.
- `src/features/activities/filterSheetRelay.ts`, `FilterSheetRoute.tsx`, `src/features/sessions/SessionFilterSheet.tsx` : `countTexts` facultatif — pied « N routines correspondantes » ; absent : « N séances correspondantes ».
- `src/features/catalogue/catalogueDimensionMenus.ts` : `sessionDimensionGroups` exporté (groupes du catalogue des Séances, sans changement de logique).
- `src/features/planning/journalFilters.ts` (nouveau, module pur) : filtrage, pastilles, groupes, chiffres par facettes, sur `matchesSessionFilters` inchangé.
- `src/features/planning/JournalScreen.tsx` : bande, panneaux (couche des onglets), Statut, feuille globale ; valeurs des pastilles (catégories, zones, matériel) lues une fois par version des écritures (`keptRead`).
- `src/shared/i18n/resources/frPlanning.ts`, `enPlanning.ts` : « Rechercher ({routines})… », « {count} routine(s) », « Statut ».
- Tests : `JournalScreen.integration.test.tsx` (4 tests du sélecteur remplacés par 4 tests D-725 ; ordre des imports corrigé — la suite ne se chargeait plus : `jest` non initialisé au chargement de `Fade.tsx`, défaut préexistant), `calendarAffichageImmediat.test.tsx` (nombre lu dans la recherche à la place du compteur).

## Analyse historique

- Sélecteur « Actives · Terminées » : recette du 21/11/2026 puis lot 5 du 23/11/2026 (D-584), dans `JournalScreen` (`counterStatus`) ; remplacé par D-725, annoté dans le code.
- Précédent réutilisé : « Filtrer par routine » de l'Agenda (`61d63d48f`, `9bcf922ca`, 28/12) — pastilles, panneau et chiffres en routines ; même règle « une séance porte tous les critères ».
- Catalogue des Séances : pastilles D-723 (27/12), panneau d'un seul bloc (`6bb3300db`).

## Documentation (règle de synchronisation)

- Classe **B** (D-725, registre déjà à jour sur `origin/docs/programmes-paliers-reconciliation-20261210`, lu avec `git show`).
- Contradiction trouvée : `docs/DSF-JOURNAL-2026-11-19.md` § 2 décrit encore la bande 402 × 115 avec « Actives N · Terminées N » sans renvoi à D-725. Patch **préparé, non appliqué** : `_bmad-output/ROUTINES-PASTILLES-D725/integration-documentaire-dsf-journal.patch` (annotation datée, texte d'origine conservé) ; `git apply --cached --check` sur un index temporaire lu depuis la branche documentaire : OK.
- Figma (« Calendrier — Routines — Filtres en pastilles (proposition) ») non consulté : le composant du catalogue des Séances a été suivi tel quel, comme le permettait la demande.

## Choix techniques et interprétations (à confirmer si besoin)

- Plusieurs dimensions choisies : une même séance de la routine doit les porter toutes (règle du filtre par routine de l'Agenda). Une seule dimension : « dès qu'une de ses séances l'a », exactement.
- Chiffres des panneaux par facettes (règle des catalogues du 27/12) : recherche, Statut et filtres des autres dimensions appliqués ; Statut : recherche et tous les filtres appliqués.
- Programmes proposés : ceux des routines du Statut choisi, dans l'ordre des groupes de la liste ; un programme déjà choisi reste proposé ; « Sans programme » toujours en dernier. Une routine dont le programme est introuvable compte comme « Sans programme » (règle des groupes).
- Feuille globale (bouton filtre) : celle du catalogue des Séances (Statut, Spécialité, Catégories, Zones, Format, Matériel). Le Statut choisi dans la feuille devient celui de la pastille ; aucun ou les deux cochés : Statut inchangé (toujours renseigné). Le Programme n'a pas de section dans cette feuille (pastille seulement).
- Bouton filtre plein : efface tous les filtres, le Statut reste.

## Tests

- `npx tsc --noEmit -p .` : OK.
- `npx eslint` sur les fichiers modifiés : aucune erreur.
- `npx jest --maxWorkers=2 src/features/planning/__tests__/JournalScreen.integration.test.tsx` : 19/19.
- `npx jest --maxWorkers=2 src/features/planning/__tests__/calendarAffichageImmediat.test.tsx` : 4/4.
- `npx jest --maxWorkers=2 src/features/planning/__tests__/calendarTabSwitch.perf.test.tsx src/features/sessions/__tests__/CatalogueScreen.cat1.test.tsx` : 21/21 (budget de requêtes respecté).
- `npx jest --maxWorkers=2` sur `FilterSheetFrame.native`, `RoutineFilterSheet.filtres2612`, `RoutineFilterSheet.lignes2812`, `CatalogueScreen.e6`, `SessionFilterSheet.e6`, `translationParity`, `DimensionPanelLayer` : verts.
- Échecs préexistants, sans lien avec ce lot (fichiers non touchés) : `movementCatalogueView.d722.test.ts` (ordre des pastilles des Mouvements changé le 27/12) et `hardcodedUserText.test.ts` (textes de `src/features/programs/testing/programPerfWorld.ts`).
- Aucun test de migration ni contrôle du rendu (demande).

## À vérifier sur iPhone

- Statut Terminées → seules les routines terminées ; la pastille affiche « Terminées », sans croix.
- Programme « Sans programme » → seules les routines sans programme.
- Une catégorie → les routines dont une séance a cette catégorie, nombre exact dans le panneau.
- Bouton filtre inactif avec le seul Statut ; plein dès un autre filtre.
- Voile, pointe et place du panneau sous la bande du Calendrier (non vérifiable en Jest).

## Fichiers modifiés

- `src/shared/ui/CatalogueDimensionFilters.tsx`
- `src/features/sessions/SessionCatalogueContextBand.tsx`
- `src/features/sessions/SessionFilterSheet.tsx`
- `src/features/activities/filterSheetRelay.ts`
- `src/features/activities/FilterSheetRoute.tsx`
- `src/features/catalogue/catalogueDimensionMenus.ts`
- `src/features/planning/journalFilters.ts` (nouveau)
- `src/features/planning/JournalScreen.tsx`
- `src/shared/i18n/resources/frPlanning.ts`, `src/shared/i18n/resources/enPlanning.ts`
- `src/features/planning/__tests__/JournalScreen.integration.test.tsx`
- `src/features/planning/__tests__/calendarAffichageImmediat.test.tsx`
- `_bmad-output/ROUTINES-PASTILLES-D725/integration-documentaire-dsf-journal.patch` (préparé, non appliqué)
- `.github/orchestration/reports/2026-12-29_ROUTINES-PASTILLES-D725.md`

## Commit final et état Git

Commit unique sur `fix/routines-pastilles-d725-20261229` (hash communiqué dans le compte rendu final) ; rien poussé, rien fusionné.
