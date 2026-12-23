# 2026-12-22 — Modale Repos : cadre trop petit depuis la photo en tête

- **Demande (Hermann, 22/12/2026)** : « le cadre de la carte des repos n'est plus assez grand, je dois faire dérouler le contenu par
  défaut. Agrandir le cadre, et l'adapter quand on rajoute des repos ».
- **Branche** : `programmes/repos-cadre-hauteur-20261222`, depuis `origin/programmes/modale-repos-d702-20261222` (7c4676fd8, origine
  de la photo en tête) ; ajoutée ensuite à `programmes/recette-20261222`.

## Cause

`PlanningPopover` (haut fixe, option A du 12/12/2026) calcule la remontée de la carte avec la hauteur du seul contenu qui défile.
Depuis D-702 (photo en tête), l'en-tête est hors du défilement : il n'était pas compté, la carte se croyait entière, ne remontait
pas et le contenu défilait dès l'ouverture.

## Correction

L'en-tête fixe est mesuré (enveloppe `-fixed-header`, seulement avec `fixedTop`) et compté avec le contenu : la carte s'agrandit
vers le haut jusqu'à la limite de l'écran, et suit l'ajout d'un repos ; elle ne défile qu'une fois toute la hauteur occupée (règle
existante). La modale des dates (en-tête photo, sans haut fixe) n'est pas touchée.

## Tests

`npx jest ProgramScreens -t "haut de la carte fixe|D-702|D-690"` : 20/20 (test du haut fixe complété : en-tête compté). tsc : 0 ;
eslint (2 fichiers) : 0.

## Synchronisation

Classe A : rejoint RP-6 / option A du 12/12/2026 (carte entière tant qu'elle tient). Aucun document modifié.

## Recette iPhone

Ouvrir la modale Repos : tout le contenu est visible sans défiler ; ajouter un repos : le cadre grandit.

## Fichiers

`src/features/planning/PlanningWheelPopover.tsx`, `src/features/programs/__tests__/ProgramScreens.test.tsx`, ce rapport.
