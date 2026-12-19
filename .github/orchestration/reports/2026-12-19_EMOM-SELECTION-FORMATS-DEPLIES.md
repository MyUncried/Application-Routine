# 2026-12-19 — EMOM : mouvements sélectionnés perdus quand plusieurs formats sont dépliés

## Mission
- **Identifiant** : EMOM-SELECTION-FORMATS-DEPLIES
- **Objectif** : corriger le constat de Hermann, recette iPhone du 19/12/2026. Il le formule ainsi : « EMOM : je peux sélectionner des exercices, mais aucun n'apparaît lorsque je valide la sélection ». Il précise ensuite : « Le problème apparaît lorsqu'il y a beaucoup de format déjà déployés sur l'écran. Sinon les cartes sont bien rapatriées. » Il a fourni trois vidéos : formats repliés OK, formats dépliés KO, vue d'ensemble de la séance.
- **Branche de départ** : `feat/formats-presentation-champs` @ `ddeaa4e95`.

## Périmètre
- **Demandé** : faire réapparaître les mouvements choisis au retour de la sélection, depuis un format déplié.
- **Traité** : le retour de la modale de sélection vers les formats dépliés dans la Composition. La correction vaut pour tous les formats ; l'EMOM n'était qu'un exemple.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE**
  - La modale de sélection, sans aucun changement.
  - « + Ajouter » et « + Modifier » (remplacement de la section, D-572 et cf2-modifier-mvts).
  - Le retour vers la page du format, non dépliée.
  - Le dépliage du premier mouvement à compléter (constat e du 08/12).
- **CHANGE** : seul le format déplié qui a ouvert la sélection reprend les mouvements remis.
- **FORBIDDEN** : toute autre modification de l'écran du format ou de la Composition.

## Constats
- **Cause démontrée** : les mouvements choisis sont remis par un relais de module, repris une seule fois (`takeMovementsHandedToFormat`). Au retour, chaque format déplié (`FormatModelScreen` en place) passait dans son `useFocusEffect` et reprenait le relais avant de vérifier s'il avait ouvert la sélection. Le premier format de la liste, qui n'avait rien ouvert, vidait le relais et abandonnait les mouvements.
- **Pourquoi « beaucoup de formats déployés »** : avec un seul format déplié, le relais n'a qu'un seul preneur, donc tout fonctionne.

## Modifications
- `src/features/sessions/FormatModelScreen.tsx` : en place, le relais n'est repris que si `inlineSelectionRoleRef` est posé, c'est-à-dire si ce format a ouvert la sélection. Le comportement de la page du format est inchangé.
- `src/features/sessions/__tests__/CompositionScreen.cf2modifier.test.tsx` : nouveau test. Un Tabata et un EMOM sont dépliés, et l'ajout se fait sur l'EMOM. Le test vérifie que les mouvements arrivent dans l'EMOM et que le Tabata reste inchangé.

## Synchronisation code / documentation
- **Classe A (conformité)** : D-645 prévoit déjà que « les mouvements choisis reviennent au retour » et « s'ajoutent à la section qui l'a ouverte ».
- Aucun document modifié.

## Preuves et tests
- Le nouveau test échoue sans la correction (attendu `["x","y"]`, reçu `[]`) et passe avec : `CompositionScreen.cf2modifier` 4/4.
- `tsc --noEmit` : propre.
- 7 suites touchant le relais ou la modale de sélection : 65 réussis, 3 échecs.
  - Les 3 échecs se trouvent dans `movementPhaseDurations.a2b.integration` et `CompositionMovementFlow.integration`.
  - Ils sont **antérieurs** : identiques sur `HEAD` sans la correction.

## Hypothèses non démontrées
- L'en-tête « EMOM · 1 mouvement » avec un tableau vide, visible dans la vidéo KO, n'a pas été analysé séparément. Il est à revoir sur l'iPhone après la correction.

## À vérifier sur iPhone
- Avec plusieurs formats dépliés, faire « + Ajouter » sur l'EMOM, puis Ajouter : les mouvements doivent apparaître.
- Même vérification avec « + Modifier ».

## Commit final et état Git
Voir le commit qui contient ce rapport.
