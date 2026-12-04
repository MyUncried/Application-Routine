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
- **Aucun fichier applicatif modifié.** Synchronisation code / documentation : classe B pour les arbitrages (registre ch07, ch10) ; aucun code concerné à ce stade.

## Éléments hors périmètre

- **Arbitrages K1 à K6 :** à rendre par Hermann.
- **Après arbitrage :**
  - report dans le document de conception ;
  - mise à jour de la documentation officielle (registre, ch04, ch10, ch13) ;
  - maquettes Figma de la matrice.

## Vérifications restant à effectuer sur appareil réel

Sans objet.

## Complément — arbitrages du 4/12/2026

- **Phases parallèles :** Hermann rappelle qu'elles ne sont pas écartées si leurs routines sont distinctes. Revue corrigée : une routine appartient au plus à une phase.
- **K1 à K6 rendus par Hermann**, consignés en section K de la revue et au registre ch07 (classe B) :
  - D-650 (K1) : routine rattachée bornée à la période du programme ;
  - D-651 (K2) : phase resserrée, à l'étape 2 ;
  - D-652 (K3) : planification dans les paliers ;
  - D-653 (K4) : valeurs des paliers prioritaires sur la référence ; une incompatibilité est résolue explicitement ;
  - D-654 (K5) : flèches ▲ ▼ ;
  - D-655 (K6) : franchissement par palier, démarrage différé des routines.
- **Règles remplacées dans la cible**, annotées, en vigueur jusqu'à la mise en œuvre de l'étape 1 : D-564, D-566, D-567, D-587 et RM-275 (ch10).
- **Identifiants :** D-650 à D-655 vérifiés libres sur toutes les branches distantes (D-635, D-641, D-642, D-647 sont déjà utilisés ailleurs).
- **Avis révisé :** `CONCEPTION_APPROVED_WITH_RESERVATIONS` (conditions en section L).
- **Reste à faire :**
  - report dans le document de conception ;
  - intégration détaillée dans ch04, ch10 et ch13 ;
  - référentiel de la section F ;
  - maquettes Figma.

## Commit final et état Git

Donnés dans le compte rendu de livraison.
