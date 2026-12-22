# 2026-12-22 — THEME-COULEURS-LISTE : ouverture de la liste des thèmes, modale des dates

## Identifiant et objectif

- Mission : modale des dates du programme, ouverture de la liste des thèmes de couleurs.
- Objectif :
  - un appui sur « Thème de couleurs » fait monter la ligne en haut de la carte (défilement animé), avec la liste entière visible dessous ;
  - le choix d'un thème, ou un nouvel appui, referme la liste et la ligne redescend à sa place.

## Branche et commit de départ

- Branche `programmes/theme-couleurs-liste-20261222`, créée depuis `origin/programmes/lot-5-paliers-20261214` au commit `4243c54ba`.
- Worktree : `C:\Dev\kodjo-programmes-theme`.
- Référence : `docs/KODJO-Programme-catalogue-creation-configuration-2026-11-20.md`, paragraphe « Modale des dates — ligne Thème de couleurs ». Ce paragraphe se trouve sur la branche `feat/composition-formats-rail-20261221` (commit `32d2c99f7`), non fusionnée et absente de la branche de code.

## Périmètre demandé et traité

Les trois comportements sont traités : ouverture, fermeture à la sélection, fermeture par un nouvel appui.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - champs, libellés, ordre et états de la modale ;
  - la primitive de défilement : le `ScrollView` de `PlanningPopover` est le même, sans nouvelle modale ni geste caché.
  - Les tests existants de la modale restent verts.
- CHANGE : la position de défilement à l'ouverture et à la fermeture de la liste des thèmes.
- FORBIDDEN : réécriture de la modale. Le diff se limite à deux props optionnelles de `PlanningPopover` et à la logique d'ouverture.

## Constats

- Avant la correction, la liste s'ouvrait sous la ligne, au bas d'une carte plus haute que l'écran. Aucun défilement n'accompagnait l'ouverture, donc la liste sortait de la zone visible.

## Modifications réalisées

- `src/features/planning/PlanningWheelPopover.tsx` : deux props optionnelles.
  - `scrollRef` : référence du `ScrollView` existant.
  - `onScrollMetrics` : décalage, hauteur visible et hauteur du contenu.
  - Sans ces props, rien ne change.
- `src/features/programs/ProgramSheetScreen.tsx` :
  - position de la carte et de la ligne du thème (`onLayout`) ;
  - à l'ouverture de « THEME », le décalage d'origine est mémorisé, puis `scrollTo` animé place la ligne en haut. Le défilement est borné au maximum permis une fois la liste ouverte, et confirmé à la fin de l'ouverture du tiroir ;
  - à la fermeture (thème choisi, nouvel appui ou autre ligne), `scrollTo` animé revient au décalage d'origine ;
  - si la carte tient entière à l'écran, il n'y a aucun défilement.
- `src/features/programs/__tests__/ProgramScreens.test.tsx` : deux tests.
  - Ouverture : défilement jusqu'à la ligne.
  - Sélection : retour à la position d'origine.
  - Nouvel appui : même retour.
  - Carte entièrement visible : aucun défilement.

## Synchronisation code / documentation

- Classe **B** : demande explicite de Hermann (22/12/2026), déjà écrite dans la documentation fonctionnelle (`32d2c99f7`, autre branche).
- Rien à appliquer sur la branche de code. Consigné ici et dans le message de commit.

## Hypothèses non démontrées

- Sur iPhone, `scrollTo` animé lancé pendant que le tiroir s'ouvre peut être borné à la hauteur du contenu à cet instant. Un second `scrollTo` vers la même cible, à la fin de l'ouverture (`CIRCUIT_REVEAL_DURATION_MS`), complète alors le mouvement.
- La fluidité de cet enchaînement est à vérifier sur iPhone.

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur.
- `npx eslint` sur les fichiers modifiés : 0 erreur.
- `npx jest` sur `ProgramScreens.test.tsx` et `ProgramNew.d704.test.tsx` : 113 tests verts sur 114.
- Le seul échec est un dépassement du délai de 30 s sur un test sans rapport (« D-703, fin fixe : supprimer une phase… »), pendant que la machine était très chargée. Relancé seul, il passe.

## À vérifier sur iPhone

1. Modale des dates d'un programme dont la carte dépasse l'écran : toucher « Thème de couleurs ». Attendu : la ligne monte en haut de la carte et la liste entière est visible, sans geste.
2. Toucher un thème. Attendu : la liste se referme et la ligne redescend à sa place.
3. Rouvrir la liste, puis toucher à nouveau la ligne. Attendu : même fermeture.

## Fichiers modifiés

- `src/features/planning/PlanningWheelPopover.tsx`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- ce rapport.

## Commit final et état Git

Le commit unique et le push sont indiqués dans le message de livraison.
