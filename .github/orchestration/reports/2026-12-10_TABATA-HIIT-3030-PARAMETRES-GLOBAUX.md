# 2026-12-10 — TABATA-HIIT-3030-PARAMETRES-GLOBAUX

## Identifiant et objectif

- Mission : TABATA-HIIT-3030-PARAMETRES-GLOBAUX. Décision correspondante : D-674.
- Demande de Hermann du 10/12/2026 : « Tabata / HIIT / 30/30 : regarde Figma et la documentation, et mets à jour les paramètres globaux. »

## Branche et commit de départ

- Branche `feat/formats-presentation-champs`.
- Commit de départ : `8dad17942`, livraison D-673, PR #473.

## Périmètre demandé et traité

Paramètres globaux du Tabata, du 30/30 et du HIIT dépliés en place dans la Composition.

## Constats : Figma et documentation

| Ligne | Figma (13703:24378, 13706:24547, 13705:24401) | App avant la mission | Documentation | Arbitrage de Hermann (10/12) |
|---|---|---|---|---|
| Nombre de séries | présente | présente | — | conforme |
| Exécution (menu) | présente | présente | — | conforme |
| Récupération entre les mouvements | « Pause entre les mouvements » | « Récupération entre les mouvements » | D-648 (2) | « Figma : Pause… » |
| Récupération entre les blocs | « Récupération après l’exercice » | « Récupération » | D-648 (1) | « Figma : …après l’exercice » |
| Durée totale | absente (dans l’en-tête de la carte) | présente | D-610 (1) | « Retirer (Figma) » |
| Hauteur des lignes | pas de 40 | 35 (31 + 2 + 2) | D-673 | « Garder 35 » |

Les valeurs de la maquette (« — ») sont des données d’exemple. Les valeurs par défaut de l’app (1′00″ pour le Tabata, 0″ pour le 30/30 et le HIIT) sont conservées : aucune décision ne les change.

## Comparaison historique

Ce n’est pas un défaut, c’est une évolution arbitrée (classe B). Les libellés venaient de D-648 (07/12) et la Durée totale de D-610 (26/11). Les deux décisions sont annotées comme remplacées pour ces trois formats dépliés. Aucun succès antérieur n’est reclassé.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - page du format (récapitulatif, réédition) : libellés et Durée totale inchangés ;
  - autres formats ;
  - valeurs et règles de calcul.
- CHANGE : deux libellés ; retrait de la Durée totale, pour ces trois formats dépliés.
- FORBIDDEN : hauteur des lignes, tableaux.

Preuves PRESERVE :

- les deux changements sont conditionnés par `inline !== undefined` (et, pour le libellé de la dernière ligne, par le modèle) ;
- le test « page du format » de `FormatModelScreen.blocRecup0712` (Tabata rouvert, Durée totale puis « Récupération ») passe sans modification.

## Preuves et tests

- `tsc --noEmit` : aucune erreur.
- Nouveau test `CompositionScreen.mouvementsFormats0612` (D-674) : pour TABATA, INTERVALS_30_30 et HIIT, les lignes sont, dans l’ordre, « Nombre de séries », « Exécution », « Pause entre les mouvements », « Récupération après l’exercice », sans « Durée totale ».
- `FormatModelScreen.blocRecup0712` : libellé attendu ajusté pour ces trois formats dépliés (annotation de remplacement).
- Fichiers touchant Durée totale et récupérations, plus `formats*` : 272 réussis, 0 échec.

## Hypothèses non démontrées

- Rendu sur iPhone.

## Non corrigé / hors périmètre

- Valeurs « — » de la maquette, au lieu des valeurs par défaut : non arbitré, non modifié.

## Vérifications sur appareil réel

- Tabata, HIIT et 30/30 dépliés, deux mouvements « À la suite » :
  - quatre lignes ;
  - libellés de Figma ;
  - plus de « Durée totale » ;
  - durée dans l’en-tête de la carte.

## Fichiers modifiés

- `src/features/sessions/FormatModelScreen.tsx`
- `src/shared/i18n/resources/fr.ts`
- `src/shared/i18n/resources/enScreensActivities.ts`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `src/features/sessions/__tests__/FormatModelScreen.blocRecup0712.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Le rapport fait partie du commit de livraison sur `feat/formats-presentation-champs` (PR #473).
