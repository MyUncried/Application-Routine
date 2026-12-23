# Recette du 20/12/2026 — création de programme abandonnée, puis rattachement d'une routine

## Demande de Hermann (verbatim, 20/12/2026)
1. « Abandon de la création d'un programme : attendu, rien n'est conservé, y compris les routines créées dans ce programme. »
2. « Navigation : en quittant l'écran du programme, retour à l'écran d'origine (liste des programmes), jamais à la page de choix du format. Aucun bouton flottant ni menu ouvert sur la page de choix du format. »

## Cause (reproduite sur le vrai routeur, `ProgramCreationAbandon.integration.test.tsx`)
1. « + Planifier une séance » d'un **nouveau** programme enregistre d'abord le programme. Ce changement de `storedId` relance `loadRoutines` par `useFocusEffect` avant que la planification ait créé la routine. La liste de référence (`knownRoutinesRef`) est alors levée sur une liste vide. Au retour, la routine planifiée n'est pas notée comme créée ici. À la croix, `discardModalWork` supprime le programme et **détache** la routine (`detachAll`) au lieu de la supprimer. Sans programme, elle est ensuite proposée par « Rattacher une routine existante ». Trace :
   - `loadRoutines p-1 [] known=[]` ;
   - puis `loadRoutines p-1 ["r-2"] known=null`.

   Un programme déjà enregistré n'est pas touché, car son `storedId` ne change pas.
2. L'écran du programme ouvert depuis un format est posé sur la page « Nouveau programme ». L'enregistrement ferme les deux (`router.dismiss(2)`, D-704), mais la croix ne faisait que `router.back()` : retour à la page des formats. Le bouton flottant et son menu sont hors du fondu de l'écran ; vus sur la page des formats, ils appartenaient à l'écran du programme. Fermer l'écran jusqu'à la liste supprime cette situation. L'état exact du menu ouvert n'a pas été reproduit sous Jest (voir le rapport).

## Inventaire
- PRESERVE :
  - croix de la carte de création avant validation (retour à la page des formats) ;
  - croix d'un programme existant (`router.back()`) ;
  - suppression des routines planifiées depuis un programme existant ;
  - confirmation de la croix (paliers et routines modifiés) ;
  - enregistrement.
- CHANGE :
  - la liste de référence n'est levée qu'une fois la routine planifiée lue ;
  - croix de l'écran ouvert depuis un format : `router.dismiss(2)`.
- FORBIDDEN : tout autre changement.

## Synchronisation code / documentation
- Point 1 : **classe A**. Contrat d'écran, ch. 13 : « croix : fermeture sans enregistrer ». Décision du 23/11/2026, p4-croix : « La croix doit tout annuler », citée dans `ProgramSheetScreen`.
- Point 2 : **classe B**. Évolution explicite du 20/12/2026, à ajouter à D-704. La source normative n'existe que sur `docs/programmes-paliers-reconciliation-20261210` : patch `D704-croix-registre.patch` **préparé, non appliqué**, vérifié par `git apply --check` sur un index temporaire de `origin/docs/programmes-paliers-reconciliation-20261210` @ `6738d3ce5`.
