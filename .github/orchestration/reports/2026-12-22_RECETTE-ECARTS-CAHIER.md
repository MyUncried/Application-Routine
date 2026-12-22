# 2026-12-22 — RECETTE-ECARTS-CAHIER (rapport d'état)

## Identifiant et objectif
Hermann : « Corrige les écarts relevés dans le cahier de test. » Cahier « Recette Programmes lot 2 ».

## Branche et commit de départ
`programmes/lot-6-repetition-jours-20261221` @ `85a445b20`.

## Écarts ouverts relevés (verdict KO ou note, sans version suivante OK)
- 203 `d711-ajout-cycle` : « La nouvelle phase n'a pas son palier immédiatement, il faut enregistrer le programme pour que le palier apparaisse. »
- 204 `d711-suppression-cycle` : « Le palier reste même après enregistrement et réouverture. Il n'a pas de valeur mais un trait, la phase est
  modifiable, et le dernier palier devient alors Non atteint. La frise est alignée avec le palier. »
- 208 `abandon-creation` (note, capture IMG_1899) : « New programme libre, planifier une séance, fréquence personnalisée, sélection des
  jours puis Valider : L'écran retourne sur l'écran Nouveau format, bouton + sur l'écran, écran figé et il faut fermer l'application. Au
  retour programme apparaît dans le catalogue. »
- 209 `abandon-navigation` : KO sans note.

## Traité
- 203 — classe A (D-711 « la nouvelle charge reçoit un palier copié du précédent ») : la règle (`extendedCycleLevels`) est partagée par
  l'enregistrement (`extendCycleLevels`, comportement inchangé) et la lecture sur le brouillon (`derivationInput` avec les versions du
  brouillon : frise, fenêtre Paliers). Une routine « Fin du programme » suit la fin du brouillon. Rien n'est écrit avant la coche.
  Commit `24e022ded`. Cahier : point 203 v2.

## En attente
- 204 : règle non écrite (spec D-711 muette sur le palier d'un cycle supprimé ; « Non atteint » venait d'une interprétation). Question
  posée à Hermann : supprimer le palier avec son cycle ?
- 208 : cause non trouvée par lecture du code ni dans le journal Metro (aucune erreur JavaScript). La capture montre la page des formats
  avec le menu « + » de l'écran du programme ouvert : l'écran du programme semble remis à zéro ou retiré au retour de la planification.
  Demande à Hermann : enregistrement vidéo du parcours.
- 209 : KO sans note ; question posée (quelle partie de l'attendu échoue).

## Preuves et tests
- `npx tsc --noEmit` : OK ; eslint (2 fichiers) : 0 erreur.
- Jest : cycleLevels.d711 6/6 ; RoutineLevelsSheet, levelSchedule.d713, routineLevels.persistence, PlanningScreen.cycles.d711,
  manualLevelPass : 5 suites, 78/78.

## Fichiers modifiés
`src/features/programs/RoutineLevelService.ts`, `src/features/programs/__tests__/cycleLevels.d711.persistence.test.ts`, le présent rapport.

## Vérifications sur iPhone
Point 203 v2 du cahier.

## Commit final et état Git
Correctif `24e022ded` ; rapport : commit suivant. Branche poussée.
