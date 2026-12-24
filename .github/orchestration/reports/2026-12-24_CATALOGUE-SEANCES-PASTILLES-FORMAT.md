# 2026-12-24 — CATALOGUE-SEANCES-PASTILLES-FORMAT

## Objectif
Demandes de Hermann (24/12/2026), écran catalogue des séances :
- « que les pastilles soient du ton du code couleur du format » ;
- « Et mettre en gras la durée ».

## Départ
Branche `feat/catalogue-seances-pastilles-format-20261224`, créée depuis `origin/integration/fortime-programmes-20261211` en `58d0c55c6`.

## Périmètre demandé / traité
- Pastilles de format de la zone de contexte du catalogue des séances : teinte du format au repos (`tint`), teinte foncée sélectionnée (`dark`, libellé blanc), jetons existants `formatModelTint` (D-646) ; format libre → teinte de l'exercice libre.
- Carte de séance du catalogue : durée de la ligne basse en gras (Inter 700), zones et matériel inchangés.

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : « Toutes (N) », « 1-2 mouv. », « 3+ mouv. » ; pastilles du catalogue des mouvements et de la feuille de filtre (aucune teinte passée) ; géométrie de la zone de contexte ; comportement des pastilles ; reste de la carte.
- CHANGE : prop facultative `tone` du composant partagé `Chip` ; `formatChipTone` ; style de la durée.
- FORBIDDEN : nouveau composant de pastille, changement des jetons de format, autre écran.

## Synchronisation code / documentation
Classe B (demande explicite). `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md` : ligne 2 de la zone de contexte et ligne basse de la carte précisées (annotations datées).

## Preuves et tests
- tsc 0 ; eslint propre sur les fichiers modifiés.
- jest `--maxWorkers=2` (SessionCatalogue*, CatalogueScreen*, EmptySessionOpenFlow, MovementCatalogue*) : 20 suites, 217 + 1 tests passés (nouveau test des teintes dans `CatalogueScreen.cat1.test.tsx` ; tests de la ligne basse adaptés au texte imbriqué).

## Hypothèses non démontrées
Rendu des teintes et du gras non vu sur iPhone.

## Non corrigé / hors périmètre
Étiquettes de format posées sur les photos des cartes (fond noir translucide) : inchangées, non citées.

## À vérifier sur appareil
Teintes lisibles des pastilles, sélection, durée en gras.

## Fichiers modifiés
- src/features/activities/MovementCatalogueContext.tsx
- src/features/sessions/SessionCatalogueContextBand.tsx
- src/features/sessions/SessionCatalogueCard.tsx
- src/features/sessions/__tests__/SessionCatalogueCard.test.tsx
- src/features/sessions/__tests__/CatalogueScreen.cat1.test.tsx
- docs/Specifications-fonctionnelles/13 – Contrats d’écran.md
- ce rapport

## Commit final / état Git
Voir le message de livraison.

## Correction (2) — étiquette des photos, pastilles de contexte rétablies
Hermann : « C'est la pastille sur les photos que je voulais de couleur transparente ».
- CHANGE : étiquette de format posée sur chaque photo de la carte : fond = teinte foncée du format (`formatModelTint(...).dark`, libre → exercice libre) à 80 % d'opacité, libellé blanc. [Fond noir à 50 % — remplacé.]
- Rétabli à l'identique de `58d0c55c6` : `Chip` (prop `tone` retirée), `SessionCatalogueContextBand`, `CatalogueScreen.cat1.test.tsx`. Pastilles de la zone de contexte neutres.
- Durée en gras : conservée.
- Doc (classe B) : contrats d'écran, annotation des pastilles marquée « remplacé », étiquette des photos précisée.
- Tests : tsc 0, eslint propre ; jest `--maxWorkers=2` SessionCatalogue*, CatalogueScreen*, EmptySessionOpenFlow : 12 suites, 128 passés (teintes Tabata et Libre vérifiées).

## Correction (3) — opacité 70 % (25/12/2026)
Hermann : « 70% ». Opacité de l'étiquette des photos 80 % → 70 % (`B3`) ; test et contrats d'écran ajustés.
