# 2026-12-28 — FILTRER-PAR-ROUTINE-PASTILLE-PROGRAMMES

## Objectif

Ajouter une pastille « Programmes » à la rangée des filtres de la modale « Filtrer par routine » (Agenda, Historique).

Décision de Hermann du 28/12/2026. Question : « Les filtres Programmes et Familles gestuelles n'ont pas de pastille dans « Filtrer par routine », ils passent par le bouton rond. On ajoute une pastille Programmes ? ». Réponse : « oui une pastille Programme ». Familles gestuelles reste sans pastille : rien n'a été demandé pour elle.

## Branche et commit de départ

- Branche : `fix/filtrer-par-routine-pastille-programmes` (worktree `C:\Dev\KODJO-PASTPROG`).
- Départ : `origin/integration/fortime-programmes-20261211` à `9d59edbce`.

## Périmètre demandé / traité

| Demandé | Traité |
|---|---|
| Pastille Programmes, mêmes composants et même mécanique que les autres (`DimensionFilterRow`, `DimensionPanelLayer`, `DimensionMenu`) | Oui |
| Même critère que la section Programmes de la feuille globale (`programIds`) ; option « Sans programme » si elle existe | Oui. Cette option n'existe pas dans la feuille globale, elle n'a donc pas été ajoutée. |
| Nombres en routines, même règle par facettes (`routineOptionCounts`) | Oui. Le code de comptage existant est réutilisé tel quel. |
| Libellé de la pastille et titre de la fenêtre : celui de la section, soit « Programmes » | Oui (`strings.screens.sessions.catalogueFilters.programs`, aucune nouvelle chaîne). |
| Groupes : aucun | Liste plate, dans l'ordre de la section. |
| Position en tête de rangée ; une pastille filtrée passe en tête et glisse, comme les autres | Oui. La rangée commune (`orderedPillKeys`) n'a pas été modifiée. |
| Pastille absente sans programme, sur le modèle de Matériel | Oui. Elle est aussi absente dans « Rattacher des routines existantes », qui ne passe pas `programs`. |
| La section reste dans la feuille globale | Oui, inchangée. |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - feuille globale (`SessionFilterSheet`) ;
  - critères (`matchesRoutineFilter`), recherche, tri ;
  - autres pastilles et leur ordre relatif ;
  - rangée et fenêtres partagées (`CatalogueDimensionFilters`) ;
  - `CenteredDialog`, `FittedPickerSheet` et `src/features/reference-data` (un autre agent y travaille) ;
  - modale de rattachement d'un programme.
- **CHANGE** :
  - `RoutineDimension` reçoit `programs`, relié au champ `programIds` ;
  - groupes, pastilles et titre de fenêtre de la dimension `programs`.
- **FORBIDDEN** :
  - pastille Familles gestuelles ;
  - option « Sans programme » ;
  - tout autre changement.

Contrôle : le diff touche uniquement `catalogueDimensionMenus.ts` (section du filtre par routine), `RoutineFilterSheet.tsx` (3 appels et 1 constante), le test `lignes2812`, la DSF et le patch.

## Analyse historique

- `c1a50849b` : ajoute les deux lignes du catalogue des Séances dans « Filtrer par routine ». Programmes et Familles gestuelles y étaient explicitement laissés sans pastille, « comme au catalogue des Séances ».
- `98834f2ae` : fusion de cette correction dans l'intégration.

La présente mission remplace cette règle pour Programmes seulement. La règle d'origine est conservée et annotée « remplacé » dans le code, la DSF et le patch D-730.

## Classe et documents

**Classe B** (évolution validée).

- `docs/DSF-AGENDA-PLANNING-2026-11-19.md` § 9 :
  - la phrase « Programmes et Familles gestuelles : feuille des filtres seulement » est annotée « remplacé pour Programmes » ;
  - un nouveau point « Pastille Programmes » cite la question et la réponse.
- Patch préparé, **non appliqué** : `_bmad-output/FILTRER-PAR-ROUTINE/integration-documentaire-registre.patch` (D-730).
  - Ajout du point « Pastille Programmes » et annotation de la règle remplacée.
  - **Le patch a été recalé** : la branche `origin/docs/programmes-paliers-reconciliation-20261210` a avancé jusqu'à `b33f0ae1b` (nouvelles entrées D-721 et D-722 sur la branche docs). L'ancien patch, ancré à la ligne 4314, ne s'appliquait plus, même avant cette mission.
  - Le patch est régénéré en fin de fichier (`@@ -4336,3 +4336,20 @@`), en LF comme le registre.
  - Vérification : `GIT_INDEX_FILE=<scratchpad>/idx git read-tree origin/docs/programmes-paliers-reconciliation-20261210` puis `git apply --cached --check` donne **OK**.
  - Avec `core.autocrlf=true`, une extraction future peut remettre le patch en CRLF. Dans ce cas, l'appliquer avec `--ignore-whitespace` (vérifié OK).
- Collision de numéros signalée : le texte de D-730 cite « D-721 » (dégradé de « Planifier un parcours », numéro du côté du code). Sur la branche docs, D-721 désigne désormais « Séance manquée d'un programme ». Ce point date d'avant cette mission ; il est à trancher lors de l'intégration documentaire.

## Tests

- `npx tsc --noEmit -p .` : OK (aucune erreur).
- `npx eslint` sur les 3 fichiers de code et de test : OK (aucune sortie).
- `rc.js` (React Compiler) :
  - `RoutineFilterSheet.tsx` : composant ignoré à cause d'un `eslint-disable` (exhaustive-deps). C'est déjà le cas sur la base ;
  - `catalogueDimensionMenus.ts` : aucun composant.
- Jest `--maxWorkers=2` sur `RoutineFilterSheet` (×3), `ProgramAttachSheet`, `animationDesListes`, `DimensionPanelLayer`, `JournalScreen.integration` et `agendaHistorique.d714` : **8 suites, 73 tests, PASS**.
- Jest complémentaire sur les autres importateurs de `catalogueDimensionMenus` :
  - `SessionFilterSheet.e6` : PASS ;
  - `movementCatalogueView.d722` : 1 échec, déjà présent sur la base et listé à ignorer.
- Quatre nouveaux tests (`RoutineFilterSheet.lignes2812.test.tsx`, « pastille Programmes ») :
  - présence en tête de rangée, absence sans programme ;
  - fenêtre « Programmes » : nombres en routines, choix qui donne le même résultat que le critère `programIds` de la feuille globale, option à 0 sans effet, « Effacer (1) » ;
  - nombres par facettes, et pastille reliée au même champ `programIds` ;
  - état cohérent avec la feuille globale : le bouton rond efface la pastille, la feuille reçoit les mêmes programmes, un choix fait dans la feuille remplit la pastille, la croix de la pastille efface.

## À vérifier sur iPhone

- La pastille « Programmes » est en tête de rangée quand au moins un programme non terminé existe.
- Sa fenêtre s'ouvre avec le voile et l'animation des autres pastilles, et affiche les nombres.
- Une fois filtrée, elle reste en tête ; une autre pastille filtrée se place après elle et glisse.

## Fichiers modifiés

- `src/features/catalogue/catalogueDimensionMenus.ts`
- `src/features/planning/RoutineFilterSheet.tsx`
- `src/features/planning/__tests__/RoutineFilterSheet.lignes2812.test.tsx`
- `docs/DSF-AGENDA-PLANNING-2026-11-19.md`
- `_bmad-output/FILTRER-PAR-ROUTINE/integration-documentaire-registre.patch`
- `.github/orchestration/reports/2026-12-28_FILTRER-PAR-ROUTINE-PASTILLE-PROGRAMMES.md`

## Commit final et état Git

Commit unique sur `fix/filtrer-par-routine-pastille-programmes` ; son hash figure dans le compte rendu de l'agent. Rien n'est poussé et rien n'est fusionné. Fichiers non suivis : aucun hors de ce commit.
