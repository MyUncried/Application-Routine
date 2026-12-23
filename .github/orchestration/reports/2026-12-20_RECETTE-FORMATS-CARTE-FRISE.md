# 2026-12-20 — RECETTE-FORMATS-CARTE-FRISE

## Mission
Demandes de recette de Hermann du 20/12/2026 (soirée) :
1. appui sur une carte de format sans retour visible ; près d'une seconde avant la modale (arbitrages : « ×1,03 + ombre », « Oui » pour l'ouverture sans fondu d'écran) ; précision : « il faut que la carte grossisse et revienne à sa taille juste après, et garde son ombre jusqu'à l'apparition de la modale » ;
2. « appuyer sur un thème de couleur doit directement refermer la liste des couleurs » ;
3. « laisser un peu plus d'espace entre la ligne des jours et le cadre des phases » ;
4. « la coche doit être grisée tant qu'on n'a pas donné un nom au programme » ;
5. « le nom écrit doit être en gras et en noir ».

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `f3c37602e`.

## Diagnostic du délai (lecture du code, non mesuré sur appareil)
Montage de l'écran du programme, puis fondu iOS de l'écran transparent (sans contenu visible), puis seulement le fondu de la carte (modale native présentée après la fin du premier fondu). Correction : ouverture de l'écran sans fondu ; `navigation.setOptions({ animation: "fade" })` à l'affichage de la carte (`onShow`) pour que toutes les fermetures gardent leur fondu. Écart à la proposition : plutôt que de faire disparaître la carte avant de fermer l'écran, le fondu d'écran est rétabli — même résultat (fermetures en fondu), aucun changement du retour.

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : contenu des cartes de format, cartes grisées (aucun fond ajouté sous leur transparence), double toucher, fermetures en fondu, réglage du thème appliqué tout de suite, frise (hors décalage vertical), règles de la carte de création.
- CHANGE : retour d'appui ; animation d'ouverture de `program-sheet` depuis un format ; fermeture de la liste des thèmes ; `phaseTop` 47 → 50 et `routinesTop` 108 → 111 ; coche de la carte photo conditionnée au nom ; police du nom.
- FORBIDDEN : liste des thèmes de « Dupliquer le programme » (non demandée, inchangée).

## Synchronisation
Classe A : demandes de recette sans règle métier nouvelle ; coche grisée conforme au complément du 5/11/2026 §18–§19. Aucun document modifié.

## Preuves et tests
- `jest ProgramNew.d704 + ProgramScreens + ProgramCreationAbandon.integration + dayStrip.frise-jour` : 141/141 PASS.
- `tsc --noEmit` OK ; `eslint` sur les fichiers touchés OK.
- Limite : le simulacre Reanimated de Jest recrée les valeurs animées à chaque rendu ; la pulsation et l'ombre ne sont pas observables en test (câblage testé seulement).

## Hypothèses non démontrées
Gain de temps réel à l'ouverture ; rendu de la pulsation et de l'ombre ; couleur « noir » = `colors.textPrimary` (#141414, noir de la charte), déjà utilisée avant — seul le gras change visiblement.

## Vérifications sur appareil
Cahier « Recette Programmes lot 2 », points 220 à 225.

## Fichiers modifiés
`app/_layout.tsx`, `src/features/programs/ProgramNewScreen.tsx`, `ProgramSheetScreen.tsx`, `ProgramFormatHeader.tsx`, `ProgramPlan.tsx`, tests `ProgramNew.d704`, `ProgramScreens`, `ProgramCreationAbandon.integration`, `dayStrip.frise-jour`.

## Commit final
Code : `bc4dafae4`. Rapport : commit qui contient ce fichier.

## État Git
Branche propre, poussée sur origin, sans fusion, rebase ni force-push.
