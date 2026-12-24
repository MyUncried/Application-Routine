# 2026-12-24 — FORTIME-CADRE-MOUVEMENTS-EXECUTES

## Objectif
Corriger la régression signalée par Hermann (capture iPhone, 24/12/2026, 16:23) : dans le tiroir global du For time, le cadre « Mouvements exécutés » était écrasé ; les pictogrammes des options chevauchaient le titre, sans fond ni libellé.

## Branche et départ
`fix/fortime-cadre-mouvements-executes-20261224`, créée depuis `origin/integration/fortime-programmes-20261211` à `8a529a7a2`.

## Diagnostic historique
- **Dernier état correct :** avant `7861ae506` (24/12, « For time — correction du 24/12 »), les emplacements des options portaient `flex: 1`. Ils prenaient donc la hauteur de leur contenu.
- **Introduction du défaut, démontrée :** `7861ae506` remplace `flex: 1` par une largeur calculée (`{ width }`). L'option (`executionOption`) garde son `flex: 1`. Or `flex: 1` impose une base de 0 dans un emplacement sans hauteur, ce qui ramène l'option à 0 de haut.
- **Pourquoi les tests ne l'ont pas vu :** ils contrôlent les largeurs, pas la hauteur. Le défaut a été détecté par la recette iPhone.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE :** ordre des options (En alternance | À la suite), largeurs calculées, animation de 500 ms, cadre de récupération en fondu, couleurs et libellés.
- **CHANGE :** retrait du seul `flex: 1` du style `executionOption`. La hauteur de 64 s'applique de nouveau.
- **FORBIDDEN :** toute autre modification du tiroir.

## Synchronisation code / documentation
Classe A : retour au rendu déjà décidé (Figma, décision de Hermann du 24/12). Aucun document touché.

## Tests
- `tsc --noEmit` : 0.
- `jest --maxWorkers=2` sur FormatModelScreen* et CompositionScreen.mouvementsFormats0612 : 16 suites, 231 tests réussis, 32 ignorés.
- Test ajouté : chaque option garde ses 64 de haut et n'a pas de `flex` dans un emplacement à largeur calculée.

## Reste à vérifier sur iPhone
Le cadre « Mouvements exécutés » montre de nouveau les deux options (fond, pictogramme, libellé), en alternance comme à la suite.

## Fichiers
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- ce rapport

## Commit et état Git
Voir le message de clôture.
