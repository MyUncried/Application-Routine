# 2026-12-27 — THEME-PHOTO-LISTE

## Identifiant et objectif
Suite de THEME-DEFILE-ENTETE. Hermann a constaté sur l'iPhone, après rechargement, que rien n'était corrigé.
Ses précisions :
- seconde vidéo, 02:34 ;
- « Création d'un programme, affichage de la modale, la photo est là. Enregistrement du programme, ouverture du programme, ouverture de la modale : pas de photo » ;
- « le problème du défilement du thème apparaît quelle que soit la modale ».

## Branche et commit de départ
`fix/theme-bandeau-liste`, depuis `dfdf6927e`.

## Constats
- Le bundle servi par Metro 8081 contient bien la livraison précédente. Dans la vidéo, l'en-tête reste fixe.
- La « photo » est celle du format (`ProgramFormatHeader`), affichée seulement à la création. Mon interprétation précédente (en-tête croix / coche) était fausse.
- Le « défilé » vient de `PeriodDrawer`, dont le contenu est calé sur le bas de la zone. Pendant l'ouverture, la liste des 9 thèmes se découvre par le bas, Terracotta d'abord : elle semble défiler jusqu'à Doux.
- Les deux listes des thèmes sont concernées : modale des dates (création et programme enregistré) et feuille de copie.

## Analyse historique
- Calage sur le bas : choix du 12/12/2026 pour les tiroirs (contenu qui « sort de sous la ligne »). Il convient aux roues et aux calendriers. Pour une liste de 9 lignes, il se lit comme un défilement. Ce n'est pas une régression : la liste a eu ce comportement dès son ajout.
- Photo : la migration 076 (24/12/2026) enregistre le format, mais l'en-tête photo n'a jamais été repris pour un programme enregistré.

## Modifications
- **CHANGE** :
  - `PeriodDrawer` reçoit l'option `contentAtTop`, appliquée aux deux listes des thèmes ;
  - la modale des dates d'un programme enregistré avec un format affiche la photo du format (croix, coche).
- **PRESERVE** :
  - les autres tiroirs (calés sur le bas) ;
  - la modale de création ;
  - l'en-tête simple pour un programme sans format ;
  - la position de défilement du thème (livraison précédente).
- **FORBIDDEN** : aucun autre écran.
- Un essai (carte bornée sous la zone de contexte) a été retiré après la précision de Hermann : non demandé.

## Classe
- **A** pour la photo : règle du 20/12/2026, « la photo avec les boutons ne doit jamais disparaître ».
- **A** pour le défilé : PROG 13e du 22/12/2026, plus la règle générale des mouvements.
- Documents mis à jour : aucun.

## Tests
- ProgramScreens, ProgramNew.d704 et ProgramSheet.dureeRepos.d702 :
  - premier passage : 154 réussis, 1 échec, celui du nouveau test (le tiroir fermé est masqué à l'accessibilité) ;
  - nouveau test corrigé et relancé : réussi.
- `tsc` : 0 erreur.

## À vérifier sur iPhone
- Programme enregistré, modale des dates : photo du format en tête.
- Liste des thèmes, dans la modale des dates comme dans la copie : elle se déroule de haut en bas, sans défilement de ses lignes.

## Fichiers modifiés
- `src/features/programs/PeriodDrawer.tsx`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/ProgramCopySheet.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- ce rapport
