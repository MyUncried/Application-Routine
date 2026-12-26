# 2026-12-26 — FILTRE-ROUTINES-PROGRAMME

## Mission

Demande de Hermann (26/12/2026), texte exact :

> ajoute le critère du Programme (actifs) dans la liste des filtre du catalogue des routines de l'agenda et de l'historique.

- Branche : `feat/filtre-routines-programme`, créée depuis `integration/fortime-programmes-20261211` @ `451b6755d`. Worktree `C:\Dev\KODJO-FILTREPROG`.
- Périmètre demandé : la feuille « Filtres » de la modale « Filtrer par routine », ouverte depuis l'Agenda et l'Historique.
- Périmètre traité : le même.
  - L'Agenda et l'Historique sont deux listes du même écran (`CalendarWeekScreen`, D-714). Ils ouvrent la même modale (`/agenda-routine-filter`).
  - La modale « Rattacher des routines existantes » d'un programme réutilise la même modale, mais ne reçoit pas ce critère : Hermann ne la cite pas.

## Constats

- Les critères de la feuille propres au filtre par routine sont Format, Spécialités, Familles gestuelles et Matériel (recette du 26/12/2026). Ils portent sur les séances de la routine.
- Le programme est une donnée de la routine (`routine.programId`). Un programme est actif s'il n'est pas terminé (`programStatus` : ni terminé à la main, ni passé sa fin).

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - la feuille des filtres du Catalogue des séances, du Journal, de la sélection de la planification et des Formats : la nouvelle section n'apparaît qu'avec `routines` et une liste de programmes non vide ;
  - les autres critères de la modale et leur règle (OU dans une section, ET entre sections) ;
  - la modale « Rattacher des routines existantes ».
- **CHANGE** :
  - section « Programmes » après Zones corporelles : une pastille par programme non terminé, par ordre alphabétique ;
  - une routine est retenue si elle est rattachée à l'un des programmes choisis, ET les autres critères ;
  - libellé du résumé de la commande de filtre : le nom du programme.
- **FORBIDDEN** : modifier le Journal, le Catalogue des séances, ou la modale de rattachement.

## Modifications

- `sessionCatalogueFilters.ts` :
  - critère facultatif `programIds` ;
  - section `PROGRAMS`, comptée et ouverte comme les autres.
- `SessionFilterSheet.tsx` :
  - option `programs` ;
  - section « Programmes » ;
  - libellés du résumé.
- `filterSheetRelay.ts` et `FilterSheetRoute.tsx` : l'option `programs` est transmise à la feuille.
- `RoutineFilterSheet.tsx` :
  - prop `programs` ;
  - `matchesRoutineFilter` reçoit le programme de la routine.
- `app/agenda-routine-filter.tsx` : lit les programmes non terminés.
- i18n : « Programmes » / « Programs ».
- `docs/DSF-AGENDA-PLANNING-2026-11-19.md` § 9 : la règle est consignée.

## Synchronisation code / documentation

- **Classe B.** Demande explicite de Hermann, recopiée dans le DSF Agenda § 9 (« Filtres de la modale »).
- Retenu par Claude :
  - la place de la section, après Zones corporelles ;
  - l'absence de la section quand aucun programme n'est actif, comme les autres sections sans valeur.

## Preuves et tests

- `npx tsc --noEmit` : 0 erreur.
- `jest` (`--maxWorkers=1`) sur les suites des filtres (Catalogue des séances, feuille des filtres, filtre par routine) et sur l'Agenda (`CalendarWeekScreen.integration`) : 12 suites, 128 tests, tous réussis. Ce total inclut les 4 nouveaux tests du critère « Programmes ».
  - section affichée et ses pastilles ;
  - section absente sans programme ;
  - programmes et libellés transmis ;
  - filtrage combiné.

## Hypothèses non démontrées

Aucune.

## Éléments hors périmètre

- Le critère n'est pas proposé dans la modale « Rattacher des routines existantes ».

## Vérifications sur iPhone

- Agenda, puis Filtrer par routine, puis Filtres : la section « Programmes » liste les programmes non terminés. En choisir un ne garde que ses routines.
- Même contrôle depuis l'Historique.

## Fichiers modifiés

- `app/agenda-routine-filter.tsx`
- `docs/DSF-AGENDA-PLANNING-2026-11-19.md`
- `src/features/activities/FilterSheetRoute.tsx`
- `src/features/activities/filterSheetRelay.ts`
- `src/features/planning/RoutineFilterSheet.tsx`
- `src/features/planning/__tests__/RoutineFilterSheet.filtres2612.test.tsx`
- `src/features/sessions/SessionFilterSheet.tsx`
- `src/features/sessions/sessionCatalogueFilters.ts`
- `src/shared/i18n/resources/enCore.ts`
- `src/shared/i18n/resources/fr.ts`
- ce rapport

## Commit final et état Git

Voir le commit qui contient ce rapport, sur `feat/filtre-routines-programme`, fusionné dans `integration/fortime-programmes-20261211`.
