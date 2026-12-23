# 2026-12-23 — DUREE-REPOS-LIBELLES-CREATION

## Objectif
« Durée du programme repos compris + libellés des cartes de création (D-702, D-704 — 22/12/2026) ».

## Branche et commit de départ
`programmes/duree-repos-libelles-20261223`, créée depuis `origin/programmes/lot-5-paliers-20261214` (`4243c54ba`).

## Spécification
Registre, chapitre 07, branche `docs/programmes-paliers-reconciliation-20261210`, commit `dfcccb6e9`, lu sans fusion :
- D-702, « Durée et fin d'un programme avec repos insérés » ;
- D-704, « Carte de création », sous-paragraphe « Cycles avec allègement ».
Figma n'a pas été relu : la spécification donne déjà les libellés et l'ordre des lignes.

## Périmètre traité
- **A. Durée repos compris**
  - Quand le programme a des repos insérés, la durée affichée est la durée réelle de Début à Fin, dans l'unité actuelle. C'est le cas dans l'en-tête de l'écran, la carte de création et la carte des dates. En hebdomadaire avec des phases, le calcul compte les semaines du calendrier, comme avant.
  - Ligne grise « dont N semaines/jours de repos » sous la durée, dans les cartes seulement. Unité : semaines en hebdomadaire, jours en période personnalisée. Le nombre vient des jours `INSERTED` du calendrier du brouillon, entre Début et Fin.
  - Programme libre sans phases, avec des repos insérés : la valeur saisie dans la roulette est la durée totale. Le code réutilise `settingForNewEnd`, déjà employé pour une Fin choisie au calendrier ; aucun calcul n'a changé.
- **B. Libellés** : dans toutes les cartes de création, « Durée du programme » et « Fin du programme ». La carte des dates d'un programme existant garde « Durée » et « Date de fin », et l'en-tête garde « Début », « Durée », « Fin ».
- **C. Carte Cycles avec allègement**
  - Ordre des lignes : Nom, Début, Période, Semaines de charge, Nombre de cycles, Durée du programme, Fin du programme, Suivi de la douleur, Thème, Structure.
  - « Période » vaut « Semaine » ou « N jours », avec la phrase grise « Unité de durée des cycles. ».
  - « Semaines de charge » ou « Périodes de charge » : nombre seul, avec « Puis 1 semaine allégée. » ou « Puis 1 période allégée. ».
  - Le mot « phase » n'apparaît plus dans la carte.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE, vérifié par les tests**
  - Calcul de la Fin et placement des repos : aucune fonction de date modifiée.
  - Durée des phases : inchangée.
  - Repos intégrés : pas de ligne « dont », durée d'entraînement.
  - Message gris des repos insérés sous Fin : inchangé.
  - « Rythme des phases » dans les autres formats.
  - Cadenas, photo, croix et coche.
- **CHANGE** : affichage de la durée, ligne « dont », libellés, ordre de la carte Cycles.
- **FORBIDDEN, respecté** : aucun changement de calcul, aucun refactoring.

## Constats et limites
- Sur cette base, un repos inséré d'une semaine en hebdomadaire n'est accepté qu'en « Autre » : en fin de semaine, la durée doit être inférieure à la période. La correction D-702 du 22/12 (`8c0b90ca1`), sur la branche repos2 et dans la recette, le permet ; les deux se combinent.
- Programme libre sans phases : si la durée saisie finit sur un repos inséré, la Fin, dont le calcul n'a pas changé, s'arrête à la dernière semaine d'entraînement. Exemple testé : 10 semaines saisies donnent 9 semaines. À juger en recette.
- Programme libre avec une seule phase affichée : la roulette règle toujours la durée de la phase, en jours d'entraînement, alors que la ligne affiche la durée totale. Seul le cas « sans phases » était demandé.
- Blocs et Reprise : la roulette « Durée du programme » règle toujours les périodes d'entraînement des phases. Avec des repos insérés, la ligne affiche la durée totale et la ligne « dont ».

## Synchronisation code / documentation
Classe A : conformité aux règles déjà écrites (D-702 et D-704 du 22/12, commit `dfcccb6e9`). Aucun document modifié ici. Ces paragraphes existent seulement sur la branche documentaire, qui n'a pas été fusionnée.

## Tests
- `tsc --noEmit` : sans erreur.
- Nouveau fichier `ProgramSheet.dureeRepos.d702.test.tsx`, 13 tests :
  - durée en hebdomadaire et en personnalisé ;
  - ligne « dont » présente ou absente (inséré, intégré, sans repos) ;
  - en-tête sans ligne « dont » ;
  - durée saisie totale ;
  - libellés des 5 cartes ;
  - ordre et libellés de la carte Cycles, en hebdomadaire et en 10 jours ;
  - « Rythme des phases » conservé.
- `ProgramNew.d704.test.tsx` : 3 attentes mises à jour sur les nouveaux libellés ; 24/24.
- Importeurs `ProgramScreens.test.tsx` et `clock.test.ts` : 92/92.

## Vérifications sur iPhone
Les points 1 à 4 de la recette demandée.

## Fichiers modifiés
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts`
- `src/features/programs/__tests__/ProgramSheet.dureeRepos.d702.test.tsx` (nouveau)
- `src/features/programs/__tests__/ProgramNew.d704.test.tsx`
- ce rapport

## Commit final et état Git
Voir le message de livraison.
