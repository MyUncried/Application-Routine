# Rapport de mission — FORTIME-PAUSE-PLACE-IDENTIQUES-CHARGE (11/12/2026)

## Identifiant et objectif

- Mission : `FORTIME-PAUSE-PLACE-IDENTIQUES-CHARGE`, trois remarques de recette de Hermann du 11/12/2026, faites avec captures iPhone à 12:54 et 12:57.
- Branche : `feat/formats-presentation-champs` (PR #473).
- Commit de départ : `b185b2be4`.

## Périmètre demandé (texte de Hermann)

1. « Général : lorsque la charge est activée, dans le tableau en colonnes "(-)" doit être en bleu pas en gris »
2. « For Time : Lorsque la charge n'est pas activée et la pause est activée, la ligne de pause n'est pas correctement placée (la hauteur de la ligne d'objectifs doit rester la même, la pause est placée à la même hauteur avec ou sans ligne de charge) »
3. « Lorsqu'on passe en séries identiques, et qu'on modifie la valeur de l'objectif, l'option passe à variable automatiquement, et les colonnes du tableau restent en fixe. »

## Constats et comparaison historique

- **Point 1.** `TableCell` affichait toute case de charge vide en `#999EA8`, selon le Complément du 5 novembre 2026 et Figma. Classe B : nouvelle règle générale, D-682.
- **Point 2.** Introduit par `88f360654` (D-681, géométrie centrée). Sans charge, la pause montait juste sous la valeur, et le titre « Pause » chevauchait « (rép.) » (capture de 12:57). Classe B : règle précisée, D-681 (12).
- **Point 3.** C'est une anomalie, révélée par `1e2a5964c` (D-681 (7)).
  - Depuis la correction 1 du 14/11 (FT-5), un mouvement en tour est enregistré tour par tour, donc en Variables.
  - Une valeur changée dans le tableau relit la feuille des paramètres (`parametersRevision`). La feuille repart de cet enregistrement et affiche Variables.
  - Le tableau, lui, garde `seriesKind: UNIFORM` et ses colonnes grisées.
  - Attribution démontrée : présente dès `1e2a5964c`. Le test des Identiques ne vérifiait pas l'option après une saisie.

## Modifications

- `FormatTables.tsx` : `placeholderTextColor` de la charge vide passe à la couleur des valeurs modifiables quand la case n'est pas grisée. La pause n'a pas de texte d'attente propre et ne change pas.
- `ForTimeBlocks.tsx` : avec la pause, la ligne réserve la place de la charge (deux lignes secondaires), même sans charge. Le filet et le titre « Pause » suivent.
- `FormatModelScreen.tsx` : pour le For time en Identiques, la feuille reçoit des séries Identiques construites avec les valeurs du Tour 1. L'enregistrement tour par tour ne change pas.
- Test `CompositionScreen.mouvementsFormats0612` : après une saisie au Tour 1, l'option reste Identiques.
- Registre ch07 : ajout de D-681 (12) et D-682.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `mouvementsFormats0612` : 50 sur 50.
  - Une exécution précédente avait eu un échec ponctuel sur « Sans par défaut ». Ce test passe seul, puis toute la suite passe.
- `jest --maxWorkers=2 FormatModelScreen formats.recette formatKeyboard CompositionScreen.forTime FormatCard ExecutionParametersSheet src/domain/sessions/__tests__/forTime` : 51 suites, 745 tests réussis, 32 ignorés.

## Hypothèses non démontrées

- Rendu sur iPhone, que Hermann juge en direct :
  - position de la pause sans charge ;
  - absence de chevauchement du titre « Pause » avec « (rép.) » ;
  - bleu de « (—) ».

## Hors périmètre

- Les autres textes en gris ne changent pas : objectif vide, pause vide.

## Vérifications à faire sur iPhone

- For time, charge Sans, pause Avec : la valeur reste à la même hauteur que dans la ligne avec charge, et la pause est à la même hauteur avec ou sans charge.
- Charge Avec : « (—) » en bleu, en gris dans les colonnes grisées des Identiques.
- Identiques, puis saisie d'une valeur au Tour 1 : l'option reste Identiques.

## Fichiers modifiés

- `src/features/sessions/FormatTables.tsx`
- `src/features/sessions/ForTimeBlocks.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Le commit qui contient ce rapport est poussé sur `origin/feat/formats-presentation-champs`. L'arbre est propre après le push.
