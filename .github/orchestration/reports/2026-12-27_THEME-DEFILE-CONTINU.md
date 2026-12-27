# 2026-12-27 — THEME-DEFILE-CONTINU

## Identifiant et objectif
Vidéo de Hermann, 27/12/2026 02:47 : « Le défilement s'arrête et repart, ça manque de fluidité ».

## Branche et commit de départ
`fix/theme-defile-continu`, depuis `13f81d7c6`.

## Constats (vidéo, 10 images/s)
- La liste s'ouvre et la carte grandit (0,4 s).
- La carte reste ensuite immobile environ 0,5 s.
- Puis le contenu défile.

## Analyse historique
La pause vient de THEME-DEFILE-ENTETE (`b35d45594`, même jour) : le défilement était lancé par une minuterie, à la fin de l'ouverture du tiroir. Elle avait remplacé un défilement immédiat que le contenu, encore court, bornait. Attribution **démontrée**.

## Modifications
- **CHANGE** : à l'ouverture de la liste des thèmes, la position de défilement suit le tiroir image par image. Elle est menée sur le fil de l'interface (Reanimated `scrollTo`, même durée et même courbe que le tiroir), d'un seul mouvement.
- **PRESERVE** :
  - la position finale (ligne en haut) ;
  - le retour à la position d'origine à la fermeture ;
  - la primitive de défilement (`ScrollView` de `PlanningPopover`, inchangée).
- **FORBIDDEN** : aucun autre écran.

## Classe
**A** : PROG 13e et règle générale des mouvements. Documents mis à jour : aucun.

## Tests
- ProgramScreens, ProgramNew.d704 et ProgramSheet.dureeRepos.d702 : 155/155.
- Test du défilement adapté : défilement mené avec la durée du tiroir ; aucun défilement différé.
- `tsc` : 0 erreur.

## À vérifier sur iPhone
Ouverture de la liste des thèmes : un seul mouvement continu, sans arrêt.

## Fichiers modifiés
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- ce rapport
