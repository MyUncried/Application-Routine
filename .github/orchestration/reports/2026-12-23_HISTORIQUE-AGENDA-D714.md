# 2026-12-23 — HISTORIQUE-AGENDA-D714 : Historique et Agenda séparés

## Identifiant et objectif
Mission « Historique et Agenda séparés (D-714, 23/12/2026) ». Il s'agit d'ajouter au Calendrier un onglet « Historique » (ce qui s'est passé, à la date réelle) et de recentrer l'Agenda sur ce qui est prévu, à la date prévue.

## Branche et commit de départ
- Branche : `feat/historique-agenda-d714-20261223`, créée depuis `origin/programmes/lot-5-paliers-20261214`.
- Commit de départ : `4243c54ba`.

## Périmètre demandé
- CHANGE :
  1. Onglets Routines · Historique · Agenda · Plan.
  2. Historique :
     - séances exécutées à la date et à l'heure de leur lancement ;
     - créneaux expirés à leur date prévue ;
     - « prévue le <date> » pour une séance faite en avance ;
     - parcours au jour du lancement, passage de minuit compris ;
     - séances hors planification.
  3. Agenda :
     - créneaux à venir, faits ou non ;
     - « faite le <date> » pour une séance faite en avance ;
     - créneaux passés encore exécutables, jusqu'à leur expiration ;
     - plus de séances hors planification.
  4. Mêmes cartes, même navigation, même filtre ; message vide « Aucune séance réalisée cette semaine. »
- PRESERVE :
  - cartes, statuts, durées réelles, palier et actions ;
  - filtre, onglet Routines, onglet Plan (frise à la date réelle, D-706) ;
  - règles d'expiration, de rattachement et de rattrapage (D-707).
- FORBIDDEN :
  - nouveau composant de carte ou nouvelle navigation ;
  - modification des données d'exécution ou d'occurrence ;
  - refactoring hors périmètre.

## Périmètre réellement traité
Tout le périmètre demandé.
- Le calcul des cartes (`buildAgendaGroups`) reçoit la liste à produire (`view: "agenda" | "history"`).
- Le même écran `CalendarWeekScreen` affiche l'une ou l'autre liste (prop `list`).
- La route du Calendrier ouvre `CalendarWeekScreen list="history"` pour l'onglet Historique.

## Constats
- D-553 faisait tout tenir dans une seule liste :
  - séance seule exécutée à sa date réelle ;
  - parcours sous le jour du créneau ;
  - exécutions hors planification incluses.
- Le Plan (`planWeek.ts`) appelle la même fonction. Pour lui, le placement D-553 est conservé quand `view` est absent : la frise reste à la date réelle (D-706, PRESERVE).
- Le service (`PlanningService.agendaData`) fournissait déjà les occurrences hors de la semaine dont une exécution a été lancée dans la semaine. Aucun changement de données n'était nécessaire.

## Preuves et tests
- `npx tsc --noEmit -p .` : aucune erreur.
- Nouvelle suite `src/features/planning/__tests__/agendaHistorique.d714.test.ts` : 6 tests, tous verts. Chaque cas vérifie la répartition entre Historique et Agenda :
  - séance faite à l'heure ;
  - séance seule faite en avance (« faite le » / « prévue le ») ;
  - rattrapage (Agenda seulement, encore lançable ; une fois rattrapé, Historique) ;
  - créneau expiré (Historique seulement, Expirée) ;
  - parcours fait en avance et à cheval sur minuit (Historique au jour du lancement ; Agenda sur le créneau) ;
  - séance hors planification (Historique seulement).
- `CalendarWeekScreen.integration.test.tsx` :
  - les trois cas D-553 (expiré, rattrapé plus tard, hors planification) sont vérifiés dans l'Historique ;
  - un test vérifie l'ordre des onglets Routines · Historique · Agenda · Plan et la navigation vers « history ».
- `npx jest --maxWorkers=2 src/features/planning src/shared/i18n app/` : 406 tests réussis, 10 en échec, 1 ignoré.
  - Les 10 échecs sont dans `app/__tests__/formatsWindowRoute.test.tsx`, sans rapport avec cette mission.
  - Ils échouaient déjà au commit de départ `4243c54ba` : même résultat, 10 échecs, vérifié dans un worktree temporaire, depuis retiré.

## Hypothèses non démontrées
Aucune sur la logique. Le rendu sur iPhone reste à vérifier (voir la recette).

## Modifications réalisées
- `src/features/planning/agendaCards.ts` :
  - ajout du champ `view` ;
  - ajout des champs de carte `doneOn` et `plannedOn` ;
  - calcul des deux listes.
  - Choix techniques (classe D) :
    - une carte exécutée dans l'Agenda garde son heure réelle, son statut et sa durée ;
    - la mention n'apparaît que si le jour réel précède le jour du créneau ;
    - les traces « Supprimée » (D-568) restent dans l'Agenda seulement ;
    - le Plan garde le placement D-553 quand `view` est absent.
- `src/features/planning/CalendarWeekScreen.tsx` :
  - prop `list` ;
  - onglet sélectionné ;
  - message vide de l'Historique ;
  - mention « faite le / prévue le <date courte> » en tête de la ligne 2 (`detailPrefix` existant), avant le palier.
- `src/features/planning/CalendarViewTabs.tsx` : vue `history` et onglet « Historique » entre Routines et Agenda.
- `app/(tabs)/calendar.tsx` : route de la vue `history`.
- `src/features/planning/journal.ts` : `shortDate` exporté (date courte « 29 déc. » réutilisée).
- `src/shared/i18n/resources/frPlanning.ts` et `enPlanning.ts` : libellé de l'onglet, message vide, mentions.
- Tests : la nouvelle suite et l'adaptation de `CalendarWeekScreen.integration.test.tsx`.

## Synchronisation code / documentation
- Classe A : le code rejoint D-714 (chapitre 07). D-714 est déjà écrite et annotée, avec D-064 (précisé) et D-553 (remplacé), sur `docs/programmes-paliers-reconciliation-20261210` @ `f8dd2f340`. Elle est aussi reprise dans `docs/KODJO-Agenda-seances-journal-filtre-2026-11-21.md`.
- Ces documents ne sont pas sur cette branche. Il n'y a rien à préparer ni à appliquer, puisque la règle y est déjà écrite.

## Éléments non corrigés ou hors périmètre
`formatsWindowRoute.test.tsx` échouait déjà au commit de départ.

## Vérifications restant à effectuer sur appareil réel
Recette iPhone, six points (cahier « Recette Programmes ») :
1. Onglets du Calendrier.
2. Parcours fait en avance.
3. Séance seule faite en avance.
4. Créneau d'hier non fait et non expiré.
5. Créneau expiré.
6. Séance hors planification.

## Fichiers modifiés
Voir « Modifications réalisées », plus le présent rapport.

## Commit final et état Git
Indiqués dans le compte rendu de clôture : commit de la branche `feat/historique-agenda-d714-20261223`, poussé, puis intégré dans `programmes/recette-20261222`.
