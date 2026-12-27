# 2026-12-27 — DATES-CHAMPS-REPLIES

## Mission
- **Demande de Hermann** (cahier n° 752, note du 26/12/2026, dernier point restant) : « a l'ouverture de la modale, la date ou la durée ne doit pas s'étendre, la modale s'ouvre avec ses champs repliés par défaut. »
  - Les autres points de cette note sont déjà livrés : le défilement du thème (51795da6a, confirmé par Hermann le 27/12) et la photo en tête (22b4580ae).
- **Branche** : `fix/dates-champs-replies`, créée depuis l'intégration @ `fd7ee9be9`.

## Analyse historique
- Recette du 12/12/2026 : la ligne touchée était dépliée dès l'ouverture.
- Recette du 15/12/2026 : la modale s'ouvrait lignes repliées, puis la ligne touchée se dépliait une fois la modale affichée (`pendingRowRef`, `Modal.onShow`).
- La nouvelle règle de Hermann remplace celle du 15/12. Il ne s'agit pas d'une régression.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** :
  - le fondu d'ouverture (`showPendingRow` le garde) ;
  - le dépliage d'une ligne quand on la touche dans la modale ;
  - les verrous de lignes ;
  - l'ouverture sans ligne depuis « avec suivi de la douleur ».
- **CHANGE** : toucher Début, Durée ou Fin sur l'écran du programme ouvre la modale sans rien déplier.
- **FORBIDDEN** : la modale de la structure et les autres modales.

## Classe
B — évolution demandée par Hermann. Règle mise à jour dans `_bmad-output/programmes-structure-d690/spec-programmes-structure-d690.md`, section « Ouverture des modales lignes repliées » ; l'ancienne règle est annotée « remplacé ». Le registre n'a pas besoin d'être modifié : c'est une règle de comportement d'écran, déjà consignée dans la spec du lot.

## Tests
- `npx jest src/features/programs/__tests__/ProgramScreens.test.tsx --maxWorkers=2` : 115/115 PASS.
- Sans la correction : 40 échecs.
- Le helper `openPeriod` vérifie maintenant que les lignes restent repliées après l'affichage de la modale, puis touche la ligne voulue dans la modale.
- `tsc` : propre.
- ESLint : 4 erreurs, toutes antérieures à la correction et identiques sur HEAD.

## À vérifier sur iPhone
Toucher Début, Durée, puis Fin : chaque fois, la modale s'ouvre sans calendrier ni roue déplié.

## Fichiers modifiés
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `_bmad-output/programmes-structure-d690/spec-programmes-structure-d690.md`
- ce rapport
