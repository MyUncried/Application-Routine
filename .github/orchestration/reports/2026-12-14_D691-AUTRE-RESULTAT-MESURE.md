# 2026-12-14 — D691-AUTRE-RESULTAT-MESURE

## Mission

- **Demande de Hermann :** « Change le titre "Résultat mesuré" par "Autre résultat mesuré" pour tous les paramètres de mouvement, exercice libre et formats ».
- **Type :** correction de libellé.
- **Branche :** `feat/formats-presentation-champs`.
- **Commit de départ :** `b4fea6c1a`.

## PRESERVE / CHANGE / FORBIDDEN

| | Contenu |
| --- | --- |
| **PRESERVE** | Options de la ligne (Aucun, Distance…), règles d'affichage, comportement. |
| **CHANGE** | Titre de la ligne : « Autre résultat mesuré ». |
| **FORBIDDEN** | Tout autre changement. |

## Modifications réalisées

- `frExecutionParameters.ts` : `distance.resultMeasure` = « Autre résultat mesuré ». Ce libellé unique sert à toutes les lignes (exercice libre, Tabata, 30/30, HIIT ; feuille, carte dépliée, modale) et au libellé d'accessibilité du sélecteur natif.
- `CompositionScreen.mouvementsFormats0612.test.tsx` : libellés attendus mis à jour.
- Registre ch. 07 : section D-691, ancien libellé annoté « remplacé ».

**Classement :** classe B.

## Preuves et tests

- Suites touchant le libellé (`mouvementsFormats0612`, `d688`, `drawerFollow.r0912`, `FormatModelScreen.d603`, `formatModels.c3`, `src/shared/i18n`) : 192 tests ; 191 passent. L'échec restant (« For time — Sans par défaut ») est préexistant : il échoue aussi sur le code d'origine (rapport D-689).
- Aucun autre fichier applicatif modifié.

## À vérifier sur iPhone

Exercice libre en Durée, et Tabata : la ligne s'intitule « Autre résultat mesuré ».

## Fichiers modifiés

- `src/shared/i18n/resources/frExecutionParameters.ts`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Voir le commit qui contient ce rapport, poussé puis fusionné dans `integration/fortime-programmes-20261211`.
