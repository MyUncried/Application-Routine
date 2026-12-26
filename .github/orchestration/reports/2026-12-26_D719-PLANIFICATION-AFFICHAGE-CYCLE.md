# 2026-12-26 — D719-PLANIFICATION-AFFICHAGE-CYCLE

## Identifiant et objectif
D-719, demande de Hermann du 26/12/2026 (règle : commit `9da7f2d4a`, registre ch. 07). Quand on planifie une routine dans un programme en cycles, l'écran l'affiche comme un cycle qui se répète :
- Début : « Début du cycle » ;
- Pendant : « 1 cycle · <durée du cycle> » ;
- Jusqu'au : « Fin du cycle ».

Ces trois lignes sont grisées et non modifiables ; l'heure reste modifiable. Une phrase grise s'affiche sous ces lignes : « Répétée à chaque cycle, du <début> au <fin du programme>. »

Classe B. Le changement porte sur l'affichage seulement.

## Branche et commit de départ
`fix/d719-planification-cycle`, créée depuis `integration/fortime-programmes-20261211` @ `7f25d21aa`.

## Périmètre traité
- `PlanningScreen.tsx` :
  - `startValue` affiche « Début du cycle » en mode cycle.
  - `cycleDuring` calcule la durée du cycle : du début de la première charge à la fin de sa semaine allégée. Elle s'affiche en semaines, ou en jours si le nombre de semaines n'est pas entier.
  - Jusqu'au affiche « Fin du cycle ».
  - La phrase reprend les dates du programme, au format `formatShortDate`.
- i18n (fr et en) : `cycleStart`, `cycleDuring`, `cycleDuringBare`, `cycleEnd`. `cycleNotice` est réécrit et l'ancien texte est annoté « remplacé ».

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** — rien de ceci ne change :
  - les dates enregistrées : début de la Charge 1 (`startMilestone` PHASE_START) et fin du programme (`endMilestone` PROGRAM_END) ; le test « menu natif » le vérifie toujours ;
  - la génération des créneaux, les semaines allégées et les paliers ;
  - l'heure, qui reste modifiable ;
  - le verrouillage des lignes.
- **CHANGE** : les textes des lignes Début, Pendant et Jusqu'au, et la phrase grise.
- **FORBIDDEN** : aucun changement de données ni de calcul.

## Synchronisation code / documentation
Classe B. La règle est déjà au registre (`9da7f2d4a`). L'affichage D-711 « Début de Charge 1 / Fin du programme » est annoté « remplacé » dans le code.

## Preuves et tests
- `npx tsc --noEmit` : 0 erreur.
- J'ai mis à jour `PlanningScreen.cycles.d711.test.tsx` : « Début du cycle », « 1 cycle · 4 semaines », « Fin du cycle », et la phrase avec les dates du programme.
- Les 2 fichiers de test qui importent `PlanningScreen` passent : 61 tests sur 61.

## Hypothèses non démontrées
- La durée affichée est celle du premier cycle. Si les cycles d'un programme ont des durées différentes, seule celle du premier apparaît.

## Vérifications restant à faire sur iPhone
- Programme à 3 cycles de 3 + 1 semaines, planifier une séance. L'écran doit afficher :
  - Début : « Début du cycle » ;
  - Pendant : « 1 cycle · 4 semaines » ;
  - Jusqu'au : « Fin du cycle » ;
  - la phrase avec les dates du programme.
- Après enregistrement, la frise doit montrer la routine sur tout le programme.

## Fichiers modifiés
- `src/features/planning/PlanningScreen.tsx`
- `src/shared/i18n/resources/frPlanning.ts`
- `src/shared/i18n/resources/enPlanning.ts`
- `src/features/planning/__tests__/PlanningScreen.cycles.d711.test.tsx`

## Commit final et état Git
Commit de livraison sur `fix/d719-planification-cycle`, fusionné dans l'intégration.
