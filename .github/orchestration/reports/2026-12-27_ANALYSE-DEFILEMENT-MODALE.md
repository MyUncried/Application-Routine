# 2026-12-27 — ANALYSE-DEFILEMENT-MODALE

## Identifiant et objectif
Question de Hermann, posée avec une vidéo du 27/12/2026 à 03:07 : « pourquoi on ne peut pas avoir un simple défilement fluide sur une modale ? Quelle est la difficulté ? »

Mission de diagnostic. Aucun fichier applicatif n'est modifié.

## Branche et commit de départ
`docs/analyse-defilement-modale`, depuis `4b8af5d7c` (intégration).

## Périmètre
- Demandé : expliquer le manque de fluidité de l'ouverture et de la fermeture de la liste « Thème de couleurs » dans la modale des dates.
- Traité :
  - la vidéo, lue à 15 images/s ;
  - `PlanningPopover` (`src/features/planning/PlanningWheelPopover.tsx`), qui porte la carte centrée, le bas fixe et la zone qui défile ;
  - `PeriodDrawer` (le tiroir) ;
  - l'effet de défilement dans `ProgramSheetScreen.tsx`.

## Constats dans la vidéo
- **Ouverture** :
  - pendant environ 0,2 s, la carte grandit par le haut alors que le contenu reste immobile ;
  - puis le contenu défile ;
  - puis, liste déjà ouverte, un petit glissement final de quelques points.
- **Fermeture** :
  - le contenu redescend d'abord, liste encore visible ;
  - puis, une fois le défilement terminé, la carte rétrécit par le haut (environ 0,5 s).
  - On voit deux mouvements successifs, pas un seul.

## Analyse : pourquoi ce n'est pas « un simple défilement »
Le comportement demandé est devenu, par ajouts successifs, la somme de cinq règles. Chacune pose un mouvement.

| Date | Règle (Hermann) | Mouvement produit |
| --- | --- | --- |
| 12/12 | carte centrée, qui ne dépasse pas l'écran et défile à l'intérieur | hauteur bornée, défilement interne |
| 12/12 | tiroirs : la zone s'ouvre de haut en bas | hauteur de la liste animée (tiroir) |
| 22/12 | ligne du thème en haut de la carte, liste entière visible, retour à la fermeture | défilement automatique, aller et retour |
| 25-26/12 | le bas de la modale ne bouge pas, seul le haut s'élève | carte qui grandit puis rétrécit par le haut, recentrage ensuite |
| 20 et 27/12 | photo fixe, hors de la zone qui défile | en-tête hors défilement |

Ces mouvements ne sont pas produits par le même mécanisme :

1. **Le tiroir** : animation Reanimated sur le fil de l'interface. Durée `MOTION_ZONE_MS`, courbe (0.4, 0, 0.2, 1).
2. **Le défilement** :
   - à l'ouverture, il est mené depuis ce soir par Reanimated, sur le fil de l'interface, au rythme du tiroir ;
   - à la fermeture, c'est le défilement animé natif d'iOS (`scrollTo` animé), avec sa propre durée et sa propre courbe, non réglables.
3. **La hauteur et la position de la carte** (bas fixe, recentrage) : mise en page React, calculée sur le fil JavaScript.
   - Les mesures de la carte sont volontairement gelées pendant le mouvement d'un tiroir, puis posées à la fin. C'est le correctif du 12/12 contre les saccades.
   - Le bas fixe est relâché à la fin du mouvement (correctif du 26/12).
   - Ce fil est aussi celui qui recalcule le brouillon du programme (refonte A).
4. **Les bornes du défilement** : iOS ramène toute position demandée dans la plage permise par le contenu à cet instant. Pendant l'ouverture, ce contenu grandit image par image : une position demandée trop tôt est réduite, puis rattrapée. C'est le petit glissement final.

**Démontré** (code et vidéo) : à la fermeture, deux moteurs différents se succèdent, le défilement natif d'iOS puis le rétrécissement de la carte. Il n'existe aucun point commun qui les synchronise.

**Plausible** (non mesuré sur l'appareil) :
- le petit glissement de fin d'ouverture vient des bornes du défilement, ou des mesures posées en fin de mouvement ;
- les à-coups ponctuels viennent du fil JavaScript occupé.

En résumé, la difficulté ne tient pas au défilement lui-même. Elle tient à ce que quatre mouvements (tiroir, défilement, hauteur de la carte, recentrage) sont pilotés par trois moteurs (Reanimated, iOS, mise en page React), chacun ajouté par un correctif distinct. Chaque correctif a réglé le symptôme du jour sans réunir les mouvements. C'est le patchwork que Hermann a déjà relevé ailleurs.

## Pistes (non engagées : décision de Hermann)
- **A — Un seul moteur.** Une seule valeur d'animation, sur le fil de l'interface, pilote à la fois :
  - la hauteur du tiroir ;
  - la position de défilement ;
  - la hauteur de la carte, à l'ouverture comme à la fermeture.

  Plus de `scrollTo` natif animé, plus de mesures posées en fin de mouvement. Comportement visible inchangé, en un seul trait.

  Cela touche `PlanningPopover`, composant partagé par d'autres modales. Effort moyen. Il faut une autorisation de changement (CHANGE_REQUEST) et une contre-recette des autres modales.
- **B — Simplifier le comportement.** Abandonner l'une des règles qui se combinent mal. Par exemple :
  - liste ouverte sans faire remonter la ligne ;
  - ou carte qui grandit librement, sans bas fixe ;
  - ou choix du thème dans un menu natif iOS, qui suit la règle des primitives natives et supprime tout défilement.

  Effort faible. C'est une décision produit.
- **C — Garder l'existant et corriger au cas par cas.** Déconseillé : c'est ce qui a mené à la situation actuelle.

## Hypothèses non démontrées
- La part du fil JavaScript occupé dans les à-coups : aucune mesure de performance n'a été faite sur l'iPhone.

## Preuves et tests
- Vidéo `ScreenRecording_12-27-2026_03-07-03_1.mp4` : planches d'images à 15 images/s.
- Lecture du code aux références citées.
- Aucun test n'était applicable : diagnostic sans modification du code.

## Modifications réalisées
Ce rapport seulement.

## À vérifier sur appareil réel
Selon la piste choisie.

## Fichiers modifiés
- `.github/orchestration/reports/2026-12-27_ANALYSE-DEFILEMENT-MODALE.md`
