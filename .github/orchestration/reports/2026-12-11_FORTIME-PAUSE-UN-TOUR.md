# Rapport de mission — FORTIME-PAUSE-UN-TOUR (11/12/2026)

## Identifiant et objectif

- Mission : `FORTIME-PAUSE-UN-TOUR`. Remarque de recette de Hermann du 11/12/2026.
- Branche : `feat/formats-presentation-champs` (PR #473). Commit de départ : `ad469d1ea`.

## Périmètre demandé

« Pause entre les séries ne doit pas s'afficher s'il n'y a qu'un tour. »

## Constats et comparaison historique

`88f360654` (D-681) affichait la ligne « Pause entre les séries » quel que soit le nombre de tours. Avec un seul tour, il n'y a pas de pause à jouer, puisque la dernière série n'en a jamais. Le tableau pouvait quand même montrer le titre « Pause » et le filet. Classe B : règle précisée, notée D-681 (13) au registre.

## Modifications

- `FormatModelScreen.tsx` : `seriesPause` n'est transmis à la feuille que si le mouvement a plus d'une série (`forTimeSeriesCount`).
- `ForTimeBlocks.tsx` : `FOR_TIME_ACCESS.pause.shown` exige plus d'une colonne. Sans cela, il n'y a ni titre, ni filet, ni place réservée.
- Test `mouvementsFormats0612` : nouveau cas « un seul tour ». Le fixture accepte désormais un nombre de tours. Le test échoue quand on retire la correction.
- Registre ch07 : D-681 (13).

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `mouvementsFormats0612` : 51 tests sur 51 passent.
- `FormatModelScreen`, `formats.recette`, `formatKeyboard`, `CompositionScreen.forTime`, `FormatCard`, tests For time du domaine : 25 suites, 251 tests passent et 32 sont ignorés.

## Hypothèses non démontrées

- Extension, sans demande explicite, au buy-in et au buy-out à une seule série : la même règle s'applique dès qu'il n'y a qu'une colonne. Elle est signalée à Hermann.

## Vérifications à faire sur iPhone

- For time à 1 tour : Autres paramètres ne contient plus la ligne « Pause entre les séries », et le tableau n'affiche plus de pause.
- Passer à 2 tours : la ligne réapparaît.

## Fichiers modifiés

- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/ForTimeBlocks.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Commit qui contient ce rapport, poussé sur `origin/feat/formats-presentation-champs`. Arbre propre après le push.
