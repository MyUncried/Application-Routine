# PALIERS-ARBITRAGES — points À CLARIFIER de la conception programmes, phases et paliers

- **Objectif :** reporter les arbitrages de Hermann du 8/12/2026 sur les points À CLARIFIER de la conception (§ 14).
- **Branche :** `docs/conception-paliers-integ-20261204` (PR #464), départ `c81d1c09`.
- **Type :** documentation, classe B. Aucun fichier applicatif modifié.

## Périmètre demandé / traité

Demandé et traité : points 1 à 5 du § 14 de la conception.

## Modifications

| Fichier | Modification |
| --- | --- |
| `docs/KODJO-Conception-programmes-phases-paliers-2026-12-04.md` | § 3 changement de la période du programme ; § 6 référentiel validé (objectif durée / répétitions / distance éligible ; cadence, rotation, GPS, mesure du résultat exclus) ; § 7 ancrage, exceptions, rotation ; § 12 fin obligatoire ; § 14 réduit au recensement des paramètres de format |
| ch07 Registre | D-666 (numéro choisi après D-656 à D-665 de la branche Distance / GPS, pour éviter une collision) |
| ch10 Règles | RM-277 et RM-280 complétés |

## Preuves et tests

- Recherche des formulations « À CLARIFIER » restantes dans les fichiers touchés : seul le § 14 (recensement des formats) subsiste.
- Tests applicatifs : non applicables (documentation seule). Aucune vérification sur appareil.

## Hors périmètre / restant

- Recensement des paramètres des formats portés par un circuit, avant l'étape 1.
- Écrans Figma CE-PROG-04 (matrice des paliers) et CE-PROG-05 (phases) à concevoir.
- Dépendance : les lignes GPS / mesure du résultat renvoient à D-656 et suivantes, sur la branche Distance / GPS (PR #467) non fusionnée.

## Commit final et état Git

Voir le message de livraison.
