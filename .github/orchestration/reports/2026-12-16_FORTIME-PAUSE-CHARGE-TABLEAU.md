# 2026-12-16 — FORTIME-PAUSE-CHARGE-TABLEAU

## Mission

Hermann, 16/12/2026, recopié textuellement : « A corriger pour For Time, paramètres des mouvements, en boucle :
* Activer Pause (sans charge) change l'alignement vertical des valeurs du tableau en colonne, et ne devrait pas
* Activer Charge n'affiche pas la ligne charge sous la ligne des objectifs du tableau en colonnes »

- Branche : `feat/formats-presentation-champs` (worktree `C:\Dev\KODJO-FORMATS-CHAMPS`), départ `c0885480a`.
- Intégration : `integration/fortime-programmes-20261211` (Metro 8081).

## Périmètre

Demandé : For time déplié, mouvement de la boucle ; tableau en colonnes (une colonne par tour).
Traité : tout mouvement du tableau For time (buy-in, boucle, buy-out partagent le même tableau et la même géométrie).

## PRESERVE / CHANGE / FORBIDDEN (établi avant le code)

- PRESERVE : géométrie sans pause (ligne de 48, valeur seule à 12, valeur + charge à 6 / 29) ; filet 2 au-dessus de la pause (D-681 (8)) ;
  pause à la même hauteur avec ou sans charge (D-681 (12)) ; titre « Pause » aligné sur la ligne des pauses ; autres formats (géométrie `null`) ;
  validation des paramètres hors For time déplié ; objectif vide déjà admis (10/12).
- CHANGE : position des lignes quand la Pause est Avec ; application des paramètres du mouvement déplié quand la Charge est Avec sans valeur.
- FORBIDDEN : toucher aux autres formats, à la modale (présentation non déployée), à l'exécution, aux données enregistrées.

## Constats

1. Pause sans charge : la ligne passait de 48 à 62 et tout le groupe (valeur, place de la charge, pause) était recentré ; la valeur montait
   de 12 à 5 alors que le nom restait centré. Avec charge : 6 → 5.
2. Charge : reproduit par un test (mouvement sans charge, « Avec » dans la carte dépliée → aucune case de charge au tableau). Cause : le
   mouvement déplié applique chaque changement par la règle du ✓ ; une charge activée sans valeur (`loadKg` manquant, violation `REQUIRED`)
   rendait les paramètres invalides, donc rien n'était appliqué et `loadOn` restait faux. Seul un objectif vide était admis.

## Modifications

- `src/features/sessions/ForTimeBlocks.tsx` : `forTimeRowGeometry(charged, pauseLine)` — valeur et charge gardent leur place de la ligne de
  48 ; avec la Pause, la ligne croît de 14, la pause se place sous la place de la charge (+ filet de 2), même hauteur avec ou sans charge.
  Ancienne règle annotée « [Groupe … centré ensemble — remplacé.] ».
- `src/features/activities/ExecutionParametersSheet.tsx` : `forTimeTargetsToFill` admet aussi `loadKg` `REQUIRED` (For time déplié seulement) ;
  la charge se saisit au tableau, « — » à renseigner.
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx` : test de centrage ajusté (valeur à 6 au lieu de 5) ;
  deux tests ajoutés (Pause sans charge : valeur immobile, pause à la même hauteur qu'avec charge ; Charge Avec sans valeur : ligne affichée,
  retirée par Sans).
- Registre ch07 : D-681 (20) ajouté ; D-681 (4) et (8) annotés « remplacé le 16/12/2026 ».

## Synchronisation code / documentation

- Pause : classe B (demande explicite) — D-681 (20), annotations de (4) et (8).
- Charge : classe A (D-681 (3) : « (20 kg) » sous la valeur si Charge = Avec) ; choix technique consigné dans D-681 (20).
- Cahier de recette : rien ajouté (alignement = visuel ; charge = règle existante).

## Preuves et tests

- `npx tsc --noEmit` : propre.
- `CompositionScreen.mouvementsFormats0612`, `FormatModelScreen.c3`, `FormatModelScreen.tableauUnique`, `CompositionScreen.forTimeRepetitions`,
  `ExecutionParametersSheet.format0711` (`--maxWorkers=2`) : 167 réussis, 1 échec déjà présent avant la mission (« Sans par défaut … » : contrôle
  `execution-sheet-series-pause-control-WITHOUT` introuvable).
- `ExecutionParametersSheet.test` : 274 réussis, 2 échecs déjà présents (AC7, D-434).
- Test de reproduction de la charge : échouait avant la correction, réussit après.

## Hypothèses non démontrées

- Interprétation de « ne devrait pas » : la Pause ne déplace ni la valeur ni la charge ; la ligne s'agrandit vers le bas. Le nom reste centré
  dans la ligne agrandie (non demandé, inchangé).
- Charge appliquée avec des charges vides : même traitement que les objectifs vides (enregistrement bloqué ailleurs tant qu'ils manquent) ;
  non vérifié sur iPhone.

## Vérifications sur iPhone (Routine BMAD)

- For time, mouvement de la boucle sans charge : Pause Avec → la valeur ne bouge pas, la ligne Pause apparaît dessous.
- Même chose sur un mouvement chargé : la pause est à la même hauteur que sur le mouvement sans charge.
- Charge Avec → la ligne « — » de charge apparaît sous les objectifs, saisissable ; Sans → elle disparaît.

## Hors périmètre / non corrigé

- Échecs de tests préexistants cités ci-dessus.

## Fichiers modifiés

- `src/features/sessions/ForTimeBlocks.tsx`
- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Voir le message de livraison (commit de ce rapport) ; fusion dans `integration/fortime-programmes-20261211`.
