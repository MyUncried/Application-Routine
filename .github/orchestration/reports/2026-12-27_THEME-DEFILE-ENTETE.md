# 2026-12-27 — THEME-DEFILE-ENTETE

## Identifiant et objectif
Vidéo de Hermann (27/12/2026, 02:17) : « Corrige le défilé du thème de couleur et la photo qui a disparue ». Modale des dates ouverte depuis l'écran d'un programme existant, ligne « Thème de couleurs ».

## Branche et commit de départ
`fix/theme-defile-entete`, depuis `596eb5341`.

## Constats (vidéo lue image par image, 6 images/s)
1. Au toucher de la ligne, la liste des thèmes semble défiler de Terracotta jusqu'à Doux. Deux mouvements se chevauchent : un défilement lancé au toucher, borné au contenu encore court, et un second à la fin de l'ouverture.
2. L'en-tête de la carte (croix, « Programme », coche) défile avec le contenu et sort de la carte. La règle du 20/12/2026, « la photo avec les boutons ne doit jamais disparaître », n'était appliquée qu'à la carte de création (en-tête photo fixe).

## Analyse historique
- Défilement à l'ouverture : introduit par le correctif « Thème de couleurs » du 22/12/2026, à la demande de Hermann (PROG 13e : ligne en haut, liste entière visible). Les deux appels à `scrollTo` datent de ce correctif. Détecté le 27/12. Attribution **démontrée** par le code : appel immédiat plus appel retardé.
- En-tête : la carte de modification n'a jamais eu d'en-tête fixe. Seule la carte de création en a un (`e5de0543d`). Ce n'est pas une régression : la règle n'avait pas été étendue.

## Modifications (PRESERVE / CHANGE / FORBIDDEN)
- **CHANGE** :
  - un seul défilement animé, à la fin de l'ouverture de la liste ;
  - l'en-tête de la modale des dates ouverte depuis le programme est posé hors de la zone qui défile (`fixedHeader`), comme celui de la carte de création.
- **PRESERVE** :
  - la position finale (ligne en haut, dans la limite de la liste visible) ;
  - le retour à la position d'origine ;
  - les lignes, libellés et ordre de la modale ;
  - la carte de création.
- **FORBIDDEN** : aucune autre ligne ni aucun autre écran.

## Classe
- **A** pour l'en-tête : règle de Hermann du 20/12/2026 sur la modale.
- **A** pour le défilement : PROG 13e, décision du 22/12/2026, mouvement en un trait selon la règle générale des mouvements.
- Documents mis à jour : aucun.
- Interprétation : dans la carte de modification, « la photo » désigne l'en-tête avec ses boutons. Cette carte n'a pas de photo (elle n'en a jamais eu).

## Tests
- `ProgramScreens` : test du défilement adapté (aucun défilement au toucher, un seul en fin d'ouverture) et nouveau test de l'en-tête hors de la zone qui défile.
- `ProgramNew.d704` et `ProgramSheet.dureeRepos.d702` : verts.
- 153 tests au total ; `tsc` : 0 erreur.

## À vérifier sur iPhone
- Ouverture de la liste des thèmes : un seul mouvement, l'en-tête reste visible.
- Fermeture : retour à la position d'origine.

## Fichiers modifiés
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- ce rapport

## Commit / état Git
Voir le message de livraison.
