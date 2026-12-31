# 2026-12-31 — FICHE-MOUVEMENT-FAMILLES-GESTUELLES

## Identifiant et objectif

Mission « Fiche Mouvement : ordre unique de la Classification et familles gestuelles d'un mouvement créé » (classe B). Demandes de Hermann du 31/12/2026, recopiées textuellement :

- « Pour quelle raison, l'ordre des options de classification est-elle différente entre une fiche importée et une fiche créée ? Et par ailleurs, la famille gestuelle doit être renseigné pour une famille créée aussi. »
- « Spécialité, catégorie, zone, famille gestuelle, matériel. »
- « Choix multiple limité à 3, avec au moins une famille obligatoire pour un mouvement du catalogue publié. »

## Branche et commit de départ

`integration/fortime-programmes-20261211`, départ `7f86c5b9b`, travail dans le worktree latéral `C:\Dev\KODJO-WT-FAMILLES` (branche `wt/familles-gestuelles-20261231`), puis avance rapide (ff-only) de la ligne d'intégration.

## Périmètre demandé

1. Ordre unique de la carte Classification en consultation, création et modification.
2. Familles gestuelles d'un mouvement personnel : saisie sur le modèle de la Spécialité, trois au plus, persistance, prise en compte par les filtres.
3. « Au moins une famille obligatoire pour un mouvement du catalogue publié. »
4. Synchronisation documentaire, tests ciblés, cahier de recette, rapport.

## Périmètre réellement traité

Les quatre points. Point 3 : la publication d'un catalogue existe dans le domaine (autorisation système d'une fiche, synthèses de Bibliothèque et de catalogue) et dans l'outil d'administration `tools/catalogue-admin` ; la règle y est ajoutée. Aucun blocage à l'enregistrement d'un mouvement personnel ni au chargement d'un catalogue sur le téléphone.

## Constats

- L'écart d'ordre venait de la refonte du 23/12/2026 : en consultation, Catégorie, Zones, Spécialité, Familles gestuelles, Matériel ; en création et modification, Catégorie, Zones, Matériel, Spécialité, Familles gestuelles (seul Matériel était alors saisissable). Aucune règle écrite ne le justifiait.
- Les familles gestuelles n'existaient que pour les mouvements importés (fiche du catalogue, identité `catalogueId` + `id`), sans référentiel fixe ; la fenêtre du filtre des Mouvements les groupe par zone choisie (arbitrage E du 27/12/2026).

## Modifications réalisées

- Classification (`ActivityEditorForm`) : ordre Spécialité, Catégorie, Zones, Familles gestuelles, Matériel partout ; Spécialité toujours masquée en consultation sans spécialité ; ligne Familles gestuelles ouvrante pour un mouvement personnel (`gesturalFamilyAccess`).
- Domaine (`Movement`) : `gesturalFamilies` (catalogue, identifiant, libellé), trois au plus (`MOVEMENT_GESTURAL_FAMILY_MAX`), sans doublon ; détection de changement (`movementSave`).
- Données : migration 084, table additive `movement_gestural_families` (version 84) ; dépôt : écriture, lecture groupée dans la requête existante (budget de lecture de la liste inchangé), `listGesturalFamiliesByMovement`, `listBodyZonesByMovement`.
- Fenêtre `GesturalFamilyPickerModal` (même `ReferentialPickerModal` que la Spécialité, fenêtre centrée) : familles des catalogues installés, groupées sous les zones de la fiche (familles des mouvements qui portent la zone), autres familles ensuite sans titre ; « 3 familles au plus ».
- Fiche (`MovementScreen`) : brouillon, enregistrement, fenêtre ; fiche ouverte de la Composition (`ExerciseSheet`) : familles saisies affichées en lecture seule.
- Filtres : `buildMovementDimensionData` et `routineClassificationKeys` comptent les familles saisies (mêmes clés).
- Publication : `sheetPublicationAllowed` exige au moins une famille gestuelle (`sheetHasGesturalFamily`) ; message dans l'outil d'administration.

## PRESERVE / CHANGE / FORBIDDEN

| Élément | Statut | Preuve |
| --- | --- | --- |
| Libellés, placeholders, séparateurs, Niveau ; Spécialité masquée en consultation sans valeur | PRESERVE — inchangés | tests « Classification (31/12/2026) » (3), suite fiche 73/73 |
| Fenêtres Catégorie, Zones, Matériel, Spécialité ; règles des filtres | PRESERVE — inchangées | suites fiche, filtres, RoutineFilterSheet |
| Ordre des lignes, ligne Familles gestuelles, autorisation de publication | CHANGE | tests ajoutés |
| Famille obligatoire à l'enregistrement d'un mouvement personnel ; blocage du chargement ; nouvelle primitive | FORBIDDEN — non fait | — |

## Preuves et tests

- `npx tsc --noEmit` : propre. `npx eslint` des fichiers touchés : propre (un avertissement préexistant, import inutilisé du test de la fiche).
- Ciblés : `MovementScreen.b2.integration` 73/73 (dont familles, limite de trois, ordre en consultation / modification / consultation sans spécialité), `movementDimensionData.familles3112` 3/3, `MovementCatalogueFile` 59/59 (publication sans famille refusée).
- Large (`--maxWorkers=2`) : base de données, programmes, Composition, filtre par routine, catalogue, référentiels, domaine : 5013 réussis, 13 échecs, dont 8 corrigés dans ce lot (tables attendues et préparation à la version 49 des tests de migration 031, 033, 046, qui ignoraient la nouvelle table) ; les 5 autres échouent aussi sur la base `7f86c5b9b` (préexistants) : `legacyModeConfinement`, `migration041.hiit`, `CalendarWeekScreen.integration`, `ProgramCreationAbandon.integration`, `ExecutionParametersSheet` « texte agrandi » ; plus `movementCatalogueView.d722` (ordre des pastilles d'avant le 27/12).

## Hypothèses non démontrées

- « Mouvement du catalogue publié » est compris comme une fiche d'un catalogue publié par l'outil d'administration (autorisation système de publication). Le partage d'une bibliothèque personnelle (carte grisée, non développée) n'est pas concerné.

## Éléments non corrigés ou hors périmètre

- Échec préexistant : `movementCatalogueView.d722.test.ts` (ordre des pastilles des Mouvements, attendu d'avant le 27/12/2026).
- Registre (chapitre 07) : complément préparé, non appliqué (entrées D-722 et suivantes sur la branche de documentation) — texte dans `_bmad-output/FICHE-MOUVEMENT-FAMILLES-GESTUELLES/spec.md`.

## Vérifications restant à effectuer sur appareil réel

Fiche d'un mouvement créé : fenêtre Familles gestuelles (groupes sous les zones, ligne « 3 familles au plus »), enregistrement et réouverture, fiche ouverte depuis la Composition ; ordre des lignes en consultation et en modification ; filtre Famille gestuelle des Mouvements et Filtrer par routine. Cahier : lignes n° 947 à 949.

## Fichiers modifiés

Voir le commit de livraison (code, documentation : DSF Mouvements, contrat d'écran 13, DSF Agenda, format du catalogue ; spec du lot ; tests de version de la base passés à 84).

## Commit final et état Git

Commit de livraison : voir le message de commit « feat(mouvements): familles gestuelles d'un mouvement créé… » sur `integration/fortime-programmes-20261211` ; état Git propre après avance rapide et poussée.
