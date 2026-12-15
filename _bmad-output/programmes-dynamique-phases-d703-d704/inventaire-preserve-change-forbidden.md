# Programme — D-703 puis D-704 : inventaire préalable et PRESERVE / CHANGE / FORBIDDEN

- Demande de Hermann du 15/12/2026, en deux lots : lot 1, dynamique des phases (D-703) ; lot 2, page « Nouveau programme » (D-704).
- Sources : branche `docs/programmes-paliers-reconciliation-20261210`, commit `c91dc3da8`. Elles sont lues, jamais fusionnées.
- Départ du code : `e2b14def2`, branche `programmes/lot-5-paliers-20261214`.
- Ce document est publié avant toute ligne de code (règle « Conservation des acquis »). Le rapport de chaque lot démontre que chaque élément PRESERVE est resté inchangé.

## Inventaire de l'existant réutilisé tel quel

| Élément | Où | Primitives |
|---|---|---|
| Carte des dates du programme : Début, Pendant, Fin, Date de fin fixe, Période, Thème de couleurs | `ProgramSheetScreen.tsx` (`PlanningPopover` centrée, lignes `row(...)`, tiroirs `PeriodDrawer`) | `DateCalendar` (SwiftUI `DatePicker`), `PlanningWheel` (roulette SwiftUI), `Segmented` (picker SwiftUI), `Switch` natif |
| Carte de phase : Nom, Durée, Volume, Supprimer / Terminer la phase | `ProgramPhases.tsx` (`PhaseCard`) ; roue de durée `PlanningWheelPopover` | `TextInput`, roulette native |
| Fenêtre « Dupliquer le programme » (D-696) | `ProgramCopySheet.tsx`, `domain/programs/programCopy.ts` | `ModalHeader`, `DateCalendar`, `PeriodDrawer`, `PhaseThemeList` |
| Frise au jour et cadres de phase, sélection (texte et liseré bleus, `e2b14def2`) | `ProgramPlan.tsx` (`DayPhaseFrames`, `DayStrip`) | — |
| Calendrier (bandes), liste, tableau | `ProgramPlan.tsx` (`MonthView`), `ProgramPlanDescriptive.tsx`, `planDescription.ts` | — |
| Couleurs des phases (D-694), thèmes | `domain/programs/phaseThemes.ts`, `PhaseThemePicker.tsx` | — |
| En-tête et zone de contexte | `NativeSheetTop`, `ContextBand` | — |
| Bouton flottant et menu de création | `FloatingCreateButton`, `CreateMenu` | — |
| Menu contextuel natif (appui long) | modèle existant `ActivityMediaList.tsx` (`Host` → `ContextMenu` → `RNHostView`) | `ContextMenu` d'`@expo/ui/swift-ui` |
| Confirmations | `Alert.alert` natif (`askChoice`), `DecisionDialog` (« N créneaux seront supprimés ») | — |
| Échéances (D-698), repos (D-702), paliers (lot 5) | `programMilestones.ts`, `programCalendar.ts`, `phaseMutations.ts` (`snappedRests`), `RoutineLevelService.ts` | — |
| Unités et formats | `unitLabel`, `formatDayMonthYear`, `durationOfDays` (Pendant), `periodsText` (carte de phase) | — |
| Catalogue, entrée « Créer un programme » | `ProgramCatalogue.tsx`, route `program-sheet` | — |
| Préférence « silhouette » du profil | `domain/preferences/Profile.ts`, `ProfileService` | — |

## Lot 1 — D-703

### PRESERVE (inchangé)

- La carte des dates garde ses lignes, son ordre, ses tiroirs, ses primitives et sa modale. Il n'y a pas de nouvelle modale.
- La carte de phase garde ses lignes, ses styles et ses actions : Supprimer pour une phase à venir, Terminer pour la phase en cours.
- La durée de la phase unique reste en lecture seule dans sa carte (P-3) ; c'est « Pendant » qui la règle.
- La fenêtre « Dupliquer le programme » n'est pas touchée.
- La géométrie des cadres de la frise reste la même, ainsi que leurs couleurs et la sélection.
- Le calendrier, la liste et le tableau ne changent pas. La bande de la phase unique dans le calendrier reste affichée (recette du 12/12/2026).
- Les thèmes, les échéances, les repos et les paliers gardent leurs règles. Seul change ce qu'ils lisent : les phases insérées, supprimées ou redimensionnées.
- Valeurs par défaut inchangées : 4 semaines à la création, thème « Doux », période hebdomadaire (D-701), date de fin fixe désactivée.
- Libellés inchangés, sauf ceux cités au point « CHANGE ».
- « Pendant » s'affiche toujours en semaines quand la durée en est un nombre entier, sinon en jours (D-633).
- L'échéance ferme est inchangée (D-669 A01). Un repos inséré reste indisponible avec une fin fixe.

### CHANGE (demandé)

1. Domaine :
   - la durée du programme est la somme des phases ;
   - plus de période restante à répartir, plus de dépassement ;
   - la semaine partielle compte pour une semaine. Cela remplace P4 « fraction initiale ajoutée à la première phase ».
2. Mutations :
   - un ajout donne une phase de même durée que la précédente. Cela remplace la moitié prise sur la précédente (P5) et la coupure au milieu (P-4).
   - insérer avant ou après une phase ;
   - redimensionner et « Terminer la phase » selon la fin, libre ou fixe ;
   - les confirmations de report ou d'avance de la fin remplacent la question « Repousser / Réduire » de D-670.
3. Carte des dates :
   - « Pendant » et « Fin » sont en gris et non modifiables quand des phases font la durée ;
   - avec une seule phase visible, « Pendant » reste modifiable ;
   - nouvelle ligne « Phases » (interrupteur natif).
4. Frise au jour :
   - un petit cadre « + » au bout de la ligne des phases ;
   - un menu contextuel natif à l'appui long ;
   - aucun cadre quand les phases sont masquées ;
   - la durée du cadre est écrite dans l'unité de la carte de phase (en périodes).
5. Le bouton flottant perd l'option « Ajouter une phase ».
6. Une phase sans nom affiche « Phase N » (libellé gris dans la carte) quand les phases sont visibles. Cela remplace P-2, « nom du programme », pour ce cas.
7. Migration 064 : durée et fin recalculées comme la somme des phases.

### FORBIDDEN

- Remplacer une primitive native (interrupteur, roulette, calendrier, contrôle segmenté, menu contextuel) par une imitation.
- Créer une nouvelle modale pour la création, ou réécrire la carte des dates, la carte de phase ou la frise.
- Changer une unité, une valeur par défaut, un libellé ou une règle non cités ci-dessus.
- Toucher un autre écran que celui du programme, sauf le catalogue au lot 2.
- Fusionner une branche ; modifier la branche de documentation.

## Lot 2 — D-704 (inventaire, détaillé au début du lot 2)

- PRESERVE :
  - carte des dates (réutilisée comme carte de création, enrichie de lignes) ;
  - fenêtre « Dupliquer le programme », réutilisée telle quelle depuis « Partir d'un de mes programmes » ;
  - catalogue, sauf l'action « Créer un programme » ;
  - frise ;
  - thèmes.
- CHANGE :
  - « Créer un programme » ouvre la page « Nouveau programme » ;
  - coiffe photo sur la carte des dates ;
  - lignes propres à chaque format ;
  - structure créée ;
  - huit photos importées.
- FORBIDDEN :
  - nouvel objet de domaine « format » ;
  - lien gardé entre le programme et son format ;
  - carrousel PROG 12b.
