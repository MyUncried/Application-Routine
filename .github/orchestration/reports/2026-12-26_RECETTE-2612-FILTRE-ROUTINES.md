# 2026-12-26 — RECETTE-2612-FILTRE-ROUTINES

## Mission

Demande de Hermann (26/12/2026), texte exact :

> Agenda, filtre par routines, filtres :
> * retirer l'option étiquette et l'option actives, les séances actives sont filtrées par défaut (on n'affiche pas les séances archivées).
> * option Format :
>    * remplacer les symboles carrés par des pastilles
>    * activer ce filtre, il ne fonctionne pas actuellement
> * ajouter les options de filtre : spécialité, famille gestuelle, matériel

- Branche : `fix/recette-2612-filtre-routines`, créée depuis `integration/fortime-programmes-20261211` @ `bd2938672`. Worktree `C:\Dev\KODJO-R2612-FILTRE`.
- Périmètre demandé : la feuille « Filtres » de la modale « Filtrer par routine » de l'Agenda.
- Périmètre traité : le même. La modale « Rattacher des routines existantes » d'un programme est la même modale, par décision du 23/11/2026 (« la modale de sélection des routines doit être identique à celle du filtre des routines ») : elle reçoit donc les mêmes filtres.

## Constats

- La feuille de la modale était celle du Catalogue des séances : Statut, Catégories, Zones, Étiquettes, et Format en vignettes carrées.
- Le Format ne pouvait pas fonctionner pour deux raisons :
  - seule la vignette « Libre » était sélectionnable (Q-E5, lot des formats pas encore raccordé) ;
  - le format de la projection d'une séance vaut toujours « Libre ».
- Le filtre de la modale ignorait le statut des séances : les séances archivées comptaient.
- Spécialités et Familles gestuelles n'existent que sur les fiches importées. Elles sont lues avec `importedMovementClassifications`, déjà prévue pour des filtres (MOUV-UX-20261117).
- Le matériel est celui de la carte du catalogue : celui du mouvement, sinon celui de sa fiche importée (`useSessionCatalogue({ forCatalogue: true })`).

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : la feuille des filtres du Catalogue des séances, du Journal, de la sélection de la planification et des Formats. Elle n'est modifiée qu'avec `routines` ; sans cette option, le rendu est inchangé et la suite `SessionFilterSheet.e6` reste verte.
  - Sont aussi conservés : la recherche, le tri inactif, la sélection et le bouton de la modale.
- **CHANGE** : la feuille, avec `routines`, ouverte depuis la modale :
  - Statut et Étiquettes retirés ;
  - Format en pastilles (`FilterChip`, point du ton foncé du format), toutes sélectionnables ;
  - Spécialités, Familles gestuelles et Matériel ajoutés ;
  - filtrage sur les seules séances actives.
- **FORBIDDEN** : changer le Journal ou le Catalogue des séances, ou persister un format de séance.

## Modifications

- `sessionCatalogueFilters.ts` :
  - critères facultatifs `movementFormats`, `specialties`, `gesturalFamilies` et `equipment` ;
  - sections correspondantes ;
  - `matchesRoutineFilterCriteria` et `classificationKey`.
- `SessionFilterSheet.tsx` :
  - option `routines` ;
  - `ROUTINE_FILTER_FORMATS` : les Formats dans l'ordre de `FORMAT_MODEL_KEYS`, puis Libre ;
  - lecture des valeurs proposées ;
  - libellés du résumé.
  - Une section sans valeur n'est pas affichée. C'est un choix de Claude.
- `filterSheetRelay.ts` et `FilterSheetRoute.tsx` : l'option `routines` est transmise à la feuille.
- `RoutineFilterSheet.tsx` :
  - `matchesRoutineFilter` : la routine est retenue si l'une de ses séances actives répond à tous les critères ;
  - lecture des classifications.
- `app/agenda-routine-filter.tsx` et `ProgramAttachSheet.tsx` : le catalogue est lu avec `forCatalogue` pour avoir le matériel.
- i18n FR et EN : « Spécialités », « Familles gestuelles », « Matériel ».
- `jest.setup.js` : `importedMovementClassifications` est ajouté au module simulé.

## Synchronisation code / documentation

- **Classe B** : évolution validée, sur demande explicite de Hermann.
- `docs/DSF-AGENDA-PLANNING-2026-11-19.md` § 9 :
  - « même fonctionnement que sur le Journal » est annoté comme remplacé pour les filtres ;
  - le paragraphe « Filtres de la modale (26/12/2026) » est ajouté, avec la citation exacte.
- Registre (chapitre 07, D-539) : ce complément est à ajouter au patch registre déjà préparé, avec la précision D-540 sur l'expiration par routine. Préparé, non appliqué.

## Preuves et tests

- `npx tsc --noEmit` : 0 erreur.
- Nouveau test `src/features/planning/__tests__/RoutineFilterSheet.filtres2612.test.tsx`, 3 tests passés. Il vérifie :
  - les sections et leur ordre ;
  - les pastilles de Format sélectionnables ;
  - les valeurs transmises et leurs libellés ;
  - la règle des séances actives et de chaque critère.
- `RoutineFilterSheet.test`, `SessionFilterSheet.e6.test` et `ProgramAttachSheet.test` : 14 tests passés.
- Suite élargie (planning, sessions, programs, feuille des filtres) : voir le commit de clôture.

## Hypothèses non démontrées, à vérifier sur iPhone

- Rendu des pastilles et des nouvelles sections.
- Valeurs réelles de Spécialités et Familles gestuelles : elles n'apparaissent qu'avec des mouvements importés d'une Bibliothèque.
- Hors périmètre : la feuille des filtres du Catalogue des séances garde ses vignettes de Format inactives.
