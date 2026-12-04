# Rapport de mission — CONTRE-REVUE-PALIERS (4 décembre 2026)

## Identifiant et objectif

- **Mission :** `CONTRE-REVUE-PALIERS`.
- **Objectif :** contre-revue indépendante du document « KODJO_Conception_programmes_phases_paliers_2026-12-04.docx » (programmes, phases, paliers, orchestration), puis proposition de versions à la demande de Hermann.

## Branche et commit de départ

- **Branche :** `docs/contre-revue-paliers-20261204`, créée depuis `origin/main`.
- **Commit de départ :** `55131e268337d94cc328985a91a5ed0adba837b9` (même commit que celui cité par le document revu).

## Périmètre demandé et traité

- **Demandé :**
  - vérification de l'existant (code, documentation, Figma) ;
  - contre-benchmark ;
  - revue du modèle et des décisions PAL, UX-PAL, PHA, ORC ;
  - référentiel des paramètres ;
  - revue UX ;
  - cas d'usage ;
  - impacts ;
  - constats et arbitrages.
- **Traité :** tous les points, plus une proposition de versions (V1 paliers, V2 phases, V3 enchaînements conditionnels), demandée par Hermann après la première lecture.
- **Repositionnements après les remarques de Hermann (4/12) :**
  - validation = décision manuelle, sans statut ;
  - phase conservée et resserrée, en V2 ;
  - rattachement borné au programme retenu, avec segmentation de la seule partie future ;
  - impact de la rotation « x fois sur n » précisé.

## Constats principaux

- **Bloquant :** absence de versions (CR-001).
- **Majeurs :**
  - segmentation trop générale ;
  - responsabilités de la phase trop larges ;
  - planification dans les paliers ;
  - dates futures inconnues ;
  - priorité référence / cellule ;
  - ambiguïté de la règle actuelle D-564.
- **Avis :** `CONCEPTION_CHANGES_REQUESTED`. Les conditions d'approbation sont listées dans le document (section L).

## Preuves et tests

- **Tests :** aucun test applicable (mission documentaire).
- **Sources :**
  - code et documentation lus au commit de départ ;
  - écrans Figma lus sans modification (`12848:47314`, `12848:46920`, `12848:46839`, `13705:25071`) ;
  - pages du benchmark consultées le 4/12/2026.
- **Contrôle :** `git diff --check`.

## Hypothèses non démontrées

- Aucune donnée d'usage ; les priorités sont des jugements de conception.
- **Sources non vérifiées :**
  - la page d'aide Trainerize B1 n'a pas pu être ouverte ;
  - MedBridge et Nike Run Club n'ont pas été vérifiés.

## Modifications réalisées

- **Créé :** `docs/KODJO-Contre-revue-programmes-phases-paliers-2026-12-04.md`, export du document partagé [KODJO — Contre-revue programmes, phases et paliers](https://claude.ai/artifact/QudFz6xFdJNCnpdrhwckZW).
- **Créé :** ce rapport.
- **Aucun fichier applicatif, aucune règle normative modifiée.** Synchronisation code / documentation : classe D (document de revue, sans changement de règle).

## Éléments hors périmètre

- **Arbitrages K1 à K6 :** à rendre par Hermann.
- **Après arbitrage :**
  - report dans le document de conception ;
  - mise à jour de la documentation officielle (registre, ch04, ch10, ch13) ;
  - maquettes Figma de la matrice.

## Vérifications restant à effectuer sur appareil réel

Sans objet.

## Commit final et état Git

Donnés dans le compte rendu de livraison.
