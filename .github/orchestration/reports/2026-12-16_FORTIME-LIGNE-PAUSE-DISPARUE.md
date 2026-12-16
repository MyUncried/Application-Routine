# 2026-12-16 — FORTIME-LIGNE-PAUSE-DISPARUE

## Mission

Hermann, 16/12/2026, recopié textuellement : « La ligne de l'option Pause a disparue, pourquoi ? »

- Branche : `feat/formats-presentation-champs`, départ `c085ba082`. Intégration : `integration/fortime-programmes-20261211`.
- Périmètre demandé : expliquer et corriger la disparition de la ligne « Pause entre les séries » (For time, mouvement déplié).
- Périmètre traité : For time déplié uniquement.

## Constats

- Reproduit par un test : « Autres paramètres » ouvert, Pause = Avec (3 occurrences du contrôle), saisie d'une pause dans le tableau →
  0 occurrence ; le bouton « Autres paramètres » est toujours là, refermé.
- Cause : toute modification venue du tableau relit les paramètres du mouvement déplié (`parametersRevision`, recette du 09/12) en
  remontant la feuille (`key`). L'état « Autres paramètres ouvert » était local à la feuille (`useState(false)`) : il repartait fermé,
  ce qui cachait « Pause entre les séries » (et De chaque côté, Cadence).
- Défaut antérieur à la livraison `c085ba082` : c'est l'échec « Sans par défaut … » (`execution-sheet-series-pause-control-WITHOUT`
  introuvable) signalé comme préexistant dans le rapport `2026-12-16_FORTIME-PAUSE-CHARGE-TABLEAU.md`.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : relecture des paramètres après une saisie au tableau (09/12) ; « Autres paramètres » fermé à l'ouverture d'un mouvement ;
  Avec / Sans sans relecture (D-681 (9)) ; autres formats et modale inchangés.
- CHANGE : For time déplié — l'état ouvert / fermé de « Autres paramètres » survit à la relecture, par mouvement ; remis à zéro quand le
  mouvement déplié change.
- FORBIDDEN : autres formats (non cités), suppression de la relecture.

## Modifications

- `ExecutionParametersSheet.tsx` : prop facultative `advancedDisclosure { open, onChange }` (état initial et suivi du dépliage) ; absente :
  comportement inchangé.
- `FormatModelScreen.tsx` : For time déplié — mémorise l'état par mouvement (`advancedOpenRef`), remis à zéro au changement de mouvement
  déplié.
- Test `CompositionScreen.mouvementsFormats0612` : commentaire ajouté au test « Sans par défaut … », qui couvre ce cas et passe désormais.

## Synchronisation code / documentation

Classe A (D-681 (2) : ligne « Pause entre les séries » dans les Autres paramètres ; D-681 (9) : la section ne se ferme pas sur Avec / Sans).
Aucun document modifié.

## Preuves et tests

- `npx tsc --noEmit` : propre.
- `CompositionScreen.mouvementsFormats0612`, `FormatModelScreen.c3`, `FormatModelScreen.tableauUnique`, `CompositionScreen.forTimeRepetitions` :
  132 réussis, 0 échec (l'échec préexistant est résolu).
- `ExecutionParametersSheet.format0711` : réussi. `CompositionScreen.test` : 465 réussis, 2 échecs préexistants (REWORK04 D-511, réhydratation).
- `ExecutionParametersSheet.test` non relancé (prop facultative, absente hors For time déplié ; tsc propre).

## Hypothèses non démontrées

- Le cas vu par Hermann est bien celui-ci (disparition après une saisie au tableau) ; d'autres relectures (réglage du format, nombre de
  tours) passent par le même mécanisme et sont couvertes par la même correction.
- Les autres formats dépliés ont le même mécanisme de relecture ; non modifiés (non cités).

## Vérifications sur iPhone

- For time, mouvement déplié, « Autres paramètres » ouvert, Pause Avec, saisir une pause au tableau : la ligne Pause reste visible.
- Replier le mouvement puis le redéplier : « Autres paramètres » repart fermé.

## Fichiers modifiés

- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- ce rapport

## Commit final et état Git

Voir le commit de livraison contenant ce rapport ; fusion dans `integration/fortime-programmes-20261211`.
