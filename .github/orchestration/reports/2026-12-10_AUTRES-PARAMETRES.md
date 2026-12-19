# 2026-12-10 — AUTRES-PARAMETRES

## Objectif

Hermann, 10/12/2026 : « Quand l'exercice est bilatéral et avec une cadence de 10", le texte rogne sur le titre "Paramètres avancés" : Remplacer "Paramètres avancés" par "Autres paramètres" ; Remplacer le texte "De chaque côté" par "Chaque côté" (sauf si tu as une autre suggestion) ».

- Branche : `feat/formats-presentation-champs` (PR #473)
- Commit de départ : `95cb2ff2f`
- Décision : D-677 (classe B)

## Modifications

- `frExecutionParameters.ts` :
  - `advancedParameters` vaut « Autres paramètres » ;
  - noms accessibles : « Afficher les autres paramètres » et « Masquer les autres paramètres » ;
  - nouvelle chaîne `advancedSummarySides` : « Chaque côté ».
- `enExecutionParameters.ts` : « Other settings », « Show / Hide other settings », « Each side ».
- `ExecutionParametersSheet.tsx` : le résumé replié utilise `advancedSummarySides`. La ligne « De chaque côté » du groupe déplié ne change pas.
- Tests mis à jour (libellés) : `drawerFollow.r0912`, `auditFigma0712`, `mouvementsFormats0612`.
- Registre : section D-677 ; D-673 (2) annotée.

## Périmètre non traité

- Ligne « De chaque côté » des paramètres dépliés : non modifiée, la demande portait sur le texte qui rogne (le résumé).
- Pas de nouvelle suggestion de libellé : « Chaque côté » est retenu tel quel.

## Preuves et tests

- `tsc --noEmit` : OK.
- `drawerFollow.r0912`, `auditFigma0712`, `d608`, `mouvementsFormats0612` : 66 réussis, 2 ignorés.
- Suite complète non relancée : elle a été arrêtée faute de mémoire plus tôt dans la session.

## À vérifier sur iPhone

Exercice bilatéral avec une cadence de 10″ : le titre « Autres paramètres » et le résumé « Chaque côté · cadence 10″ » tiennent sur la ligne.

## Comparaison historique

Évolution de libellé demandée, pas une régression.

## État Git

Le commit de livraison contient ce rapport ; il est poussé sur `feat/formats-presentation-champs`.
