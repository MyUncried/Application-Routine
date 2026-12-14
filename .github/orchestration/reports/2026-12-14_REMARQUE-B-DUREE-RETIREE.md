# 2026-12-14 — REMARQUE-B-DUREE-RETIREE

## Mission

- **Demande de Hermann :** « J'ai terminé les tests, tu pourras ensuite corriger les écarts du cahier de recette et les autres remarques. »
- **Type :** correction de recette.
- **Branche :** `feat/formats-presentation-champs`.
- **Commit de départ :** `74bc18763`.

## Lecture du cahier

- **Lignes testées le 14/12 :** toutes OK, aucune ligne KO à reprendre.
- **Remarque a** (« Nombre de séries / tours » en buy-in / buy-out) : déjà livrée le 12/12 (`2026-12-12_CONTRE-RECETTE-ECARTS-ET-REMARQUES.md`, §3) ; sa ligne `r1212-buyin-nombre` est OK.
- **Remarque b** : traitée ici.
- **e1, e2** : « Ecarts à traiter lorsque ce sera demandé explicitement » ; non traités.

## PRESERVE / CHANGE / FORBIDDEN

| | Contenu |
| --- | --- |
| **PRESERVE** | Règle de refus de la Durée (`durationRefused`) ; liste des unités de la barre du clavier ; message « Au moins un exercice de la boucle doit être en répétitions » d'une boucle déjà sans Répétitions. |
| **CHANGE** | Ligne Mode : l'option Durée refusée est retirée au lieu d'être grisée. |
| **FORBIDDEN** | Tout autre changement. |

## Modifications réalisées

- `ExecutionParametersSheet.tsx` : ligne Mode, Durée absente quand elle est refusée.
- Registre ch. 07 : section « Remarque b du 14/12/2026 — D-690 », ancienne règle annotée « remplacé ».
- Tests adaptés (option absente au lieu de grisée) : `ExecutionParametersSheet.format0711`, `FormatModelScreen.amrapDureeRefusee0812`, `FormatModelScreen.c3`.

**Classement :** classe B.

## Hypothèse

La remarque cite « Mode » : la liste des unités de la barre du clavier, où la Durée est aussi grisée, n'est pas modifiée. À étendre si Hermann le demande.

## Preuves et tests

- Suites ciblées : 147 tests, tous passent.
- Suites larges (`src/features/activities`, `src/features/sessions`, `src/shared/i18n`, `src/domain`) : 6 173 tests ; 23 échecs, tous préexistants (base de comparaison, plus deux échecs vérifiés sur le code d'origine dans le rapport D-689).
- `tsc --noEmit` : sans erreur.

## À vérifier sur iPhone

For time, boucle dont un seul mouvement est en Répétitions : ouvrir ce mouvement. La ligne Mode ne propose pas « Durée ». AMRAP d'un seul mouvement en boucle : idem.

## Fichiers modifiés

- `src/features/activities/ExecutionParametersSheet.tsx`
- les trois tests cités
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Voir le commit qui contient ce rapport, poussé puis fusionné dans `integration/fortime-programmes-20261211`.
