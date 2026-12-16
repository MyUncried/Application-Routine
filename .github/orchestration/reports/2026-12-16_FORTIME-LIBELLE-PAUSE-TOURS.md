# 2026-12-16 — FORTIME-LIBELLE-PAUSE-TOURS

## Mission

Hermann, 16/12/2026, recopié textuellement : « Il faut donc juste changer le libellé, "Pause entre les tours", pas entre les séries, c'est
une demande qui avait déjà été faite et corrigé en son temps. Et sinon c'est ok, passer de 2 à 2 tours fait apparaître la ligne pause ».

- Branche : `feat/formats-presentation-champs`, départ `6828855d1`. Intégration : `integration/fortime-programmes-20261211`.
- Périmètre : libellé de la ligne de la Pause des paramètres d'un mouvement For time déplié.

## Constats

- Explication de « Je ne vois plus l'option Pause » : la séance de recette avait 1 tour ; la ligne est masquée à un seul tour (D-681 (13),
  Hermann du 11/12). Vérifié par test : passer de 1 à 2 tours fait apparaître la ligne, mouvement fermé comme ouvert (confirmé par Hermann).
- Libellé : « Pause entre les séries » dans le code (`frExecutionParameters.ts`). La décision « Pause entre les séries » → « Pause entre les
  tours » existe : D-635 points 9 et 10 (11/12/2026, Figma `13685:1528`), commit `adbe2c5f7`, branche documentaire
  `docs/planification-grille-creneaux` seulement (non fusionnée ici). Elle n'avait pas été reportée dans le code.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : comportement de la ligne (Sans / Avec, masquée à un tour), clé `seriesPause`, autres libellés.
- CHANGE : texte français « Pause entre les tours » (anglais : « Rest between rounds »).
- FORBIDDEN : fusion de la branche documentaire ; autres formats.

## Modifications

- `src/shared/i18n/resources/frExecutionParameters.ts` : `seriesPause` = « Pause entre les tours » (ancienne valeur annotée).
- `src/shared/i18n/resources/enExecutionParameters.ts` : « Rest between rounds ».
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx` : libellé attendu.

## Synchronisation code / documentation

Classe A : conformité à D-635 (9), (10). Source normative sur une autre branche non fusionnée : aucune modification documentaire sur cette
branche, rien à préparer (la règle y est déjà écrite). Le registre de cette branche (D-681 (2)) cite encore « Pause entre les séries » :
remplacement à faire lors de la fusion de `docs/planification-grille-creneaux` — non appliqué.

## Preuves et tests

- `npx tsc --noEmit` : propre.
- `CompositionScreen.mouvementsFormats0612`, `formats.recette0611`, `src/shared/i18n` (parité des traductions comprise) : 141 / 141.

## Hypothèses non démontrées

Aucune.

## Vérifications sur iPhone

For time, 2 tours ou plus, mouvement déplié, Autres paramètres : la ligne s'intitule « Pause entre les tours ».

## Fichiers modifiés

- `src/shared/i18n/resources/frExecutionParameters.ts`
- `src/shared/i18n/resources/enExecutionParameters.ts`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- ce rapport

## Commit final et état Git

Voir le commit de livraison contenant ce rapport ; fusion dans `integration/fortime-programmes-20261211`.
