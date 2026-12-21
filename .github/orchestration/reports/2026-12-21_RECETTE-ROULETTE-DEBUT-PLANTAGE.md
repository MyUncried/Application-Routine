# 2026-12-21 — RECETTE-ROULETTE-DEBUT-PLANTAGE

## Identifiant et objectif
Correction de recette : « Nouveau programme > programme libre, hebdomadaire : lorsqu'on fait défiler les dates, l'application
plante » (Hermann, 21/12/2026). Précisions : « Ça plante sans arriver au bout » ; « L'écran se ferme » (vidéo
ScreenRecording_12-21-2026_23-12-55) ; après la première correction : « Ça a planté de nouveau sur le programme libre, même
roulette ». Deux rapports de plantage fournis (RoutineDev-2026-12-22-004626.ips et -004732.ips).

## Branche et commit de départ
`programmes/lot-6-repetition-jours-20261221` @ `46211b5f0` (C:\Dev\kodjo-programmes-lot2).

## Périmètre demandé / traité
Demandé : supprimer le plantage au défilement de la roulette du Début (programme libre, hebdomadaire).
Traité : calendriers de la Fin de la carte de création et de la modale des dates (`ProgramSheetScreen`), programme libre et
Objectif date (même mécanisme).

## Historique et attribution
1. Première correction, `6ab9e9c2a` : libellés de la roue mémorisés dans `PlanningWheel`. L'hypothèse retenue était plausible
   mais n'était pas démontrée (aucun journal natif). Hermann a reproduit le plantage, donc la cause n'était pas celle-là. Cette
   correction est retirée dans `2812ec92f`.
2. Cause démontrée par les deux rapports iOS (thread principal, SIGABRT) :
   `UIDatePicker setMinimumDate:` → `_UIDatePickerCalendarView _reload` → `UICalendarView setAvailableDateRange:` →
   `_updateCollectionViewContentInsets` → `NSAssertionHandler`, appelé depuis `UIKitDatePickerRepresentable.updateUIView`.
   Le calendrier de la Fin, replié mais monté (`PeriodDrawer`), recevait comme borne basse (`minimum`) le Début, qui change à
   chaque cran de la roulette. Le défaut a été introduit avec la roulette du Début (D-701), qui fait varier le Début cran par
   cran ; avec le calendrier, le Début ne changeait qu'à chaque toucher. Il a été détecté à la recette du 21/12/2026.

## Modifications réalisées (classe D)
- `src/features/programs/ProgramSheetScreen.tsx` : la borne basse des deux calendriers de Fin n'est posée que lorsque le tiroir
  de Fin est ouvert (`selectedRow === "END"`). Une fois le tiroir ouvert, la Fin ne se choisit toujours pas avant le Début.
- `src/features/planning/PlanningWheelPopover.tsx` : revenu à l'état de `46211b5f0`.
- `src/features/programs/__tests__/ProgramNew.d704.test.tsx` :
  - nouveau test : après un défilement du Début, le calendrier de Fin replié n'a pas de borne basse ; ouvert, sa borne est le Début ;
  - test Objectif date : le calendrier de Fin est retrouvé dans son tiroir, et non plus par sa borne basse. L'appui sur le
    cadenas grisé ouvre déjà le tiroir dans ce test, et l'appui suivant le refermait.
- `_bmad-output/programmes-lot6-repetition-jours/spec-lot6.md` : section « Correction hors lot du 21/12/2026 » mise à jour.

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : roulette du Début, valeurs, calendriers natifs, règle « Fin jamais avant le Début » (tiroir ouvert), borne haute
  inchangée. Tous restent inchangés.
- CHANGE : borne basse absente tant que le tiroir de Fin est fermé (calendrier invisible).
- FORBIDDEN : remplacement du calendrier natif, démontage du tiroir, changement du moment où le Début s'applique.

## Synchronisation code / documentation
Classe D. Documents mis à jour : aucun (pas de changement de comportement).

## Preuves et tests
- `npx tsc --noEmit` : OK.
- `npx eslint` sur les deux fichiers modifiés : 0 erreur.
- Jest : ProgramNew.d704 25/25 ; ProgramScreens 88/88.

## Hypothèses non démontrées
Le geste exact qui déclenche l'assertion de UIKit (borne basse qui dépasse le mois affiché) est déduit des rapports, pas
reproduit hors de l'iPhone.

## Non corrigé / hors périmètre
Le retard du JavaScript à chaque cran (recalcul de la période, relecture du plan) n'est pas traité.

## Vérifications sur iPhone
Cahier « Recette Programmes lot 2 », point 249 : défiler vite et longtemps la roue du Début (libre, hebdomadaire), dans les deux
sens, sans fermeture de l'appli.

## Fichiers modifiés
Voir « Modifications réalisées », plus le présent rapport.

## Commits et état Git
Première correction `6ab9e9c2a` (retirée), rapport initial `ff531a5c5`, correction `2812ec92f`, rapport mis à jour : commit
suivant. Branche poussée sur origin.
