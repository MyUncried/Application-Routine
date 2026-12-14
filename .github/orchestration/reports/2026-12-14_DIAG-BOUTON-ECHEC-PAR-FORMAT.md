# 2026-12-14 — DIAG-BOUTON-ECHEC-PAR-FORMAT

## Mission

- **Question de Hermann :** « « À l'échec » du clavier reste donc présent en AMRAP et en exercice libre. Il est absent en EMOM et en For time. C'est bien ce qui est codé ? »
- **Type :** diagnostic, sans correction.
- **Branche :** `feat/formats-presentation-champs`.
- **Commit de départ :** `098999686`.

## Périmètre

Présence du bouton « À l'échec » dans la barre du clavier, selon le format et le type de séries :

- feuille et modale des paramètres ;
- tableaux de la carte de format.

## Constats

**Vérification.** J'ai lu le code, puis rendu la feuille avec un test ponctuel temporaire, supprimé ensuite. Pour chaque contexte de format (lignes de format de `formatSheetContext`), le test donne le focus à la case, ouvre le clavier et cherche `execution-sheet-keyboard-failure`.

| Contexte | Séries identiques (Cible commune) | Séries variables (cases du tableau) |
| --- | --- | --- |
| Exercice libre | bouton présent (tests D-688) | bouton présent |
| AMRAP, mouvement d'une boucle | bouton présent | bouton présent |
| For time (seul ou en boucle) | absent | **présent** |
| EMOM | absent (`stopTarget`) ; aucune case dans le rendu du test | **présent** |
| Death by | absent (`stopImposed`) | **présent** |

**Cause.** Le bouton n'est pas filtré de la même façon selon le type de séries :

- Séries identiques : il est filtré par `uniformFailureAllowed` dans `ExecutionParametersSheet.tsx`, qui exclut For time, EMOM, Death by et le départ rapide.
- Séries variables : il dépend seulement de `failureAvailable` dans `useSheetKeyboard.ts` (« case Cible active »), sans aucune règle de format.

Cet écart existait avant la mission D-688, qui n'a pas touché `useSheetKeyboard.ts`. Il se voit davantage maintenant que la ligne a disparu.

**Carte de format.** La barre du clavier des tableaux de la carte (`FormatModelScreen`) n'a pas de bouton « À l'échec ». En AMRAP, l'échec se choisit par la case « Max » du tableau (`format-amrap-max-*`).

## Preuves et tests

Test ponctuel, non conservé. Résultat :

```
FOR_TIME seul   -> identiques:absent      | variables:BOUTON
FOR_TIME boucle -> identiques:absent      | variables:BOUTON
EMOM            -> identiques:pas de case | variables:BOUTON
DEATH_BY        -> identiques:absent      | variables:BOUTON
AMRAP boucle    -> identiques:BOUTON      | variables:BOUTON
```

## Hypothèses non démontrées

- Je n'ai pas vérifié si un tableau de séries variables est réellement accessible dans les feuilles EMOM et Death by en usage normal : la ligne du type de séries y est absente (D-604). En For time, il l'est, puisque la modale porte la ligne « Tours ».

## Modifications réalisées

Aucune modification applicative ; seul ce rapport est ajouté.

## Non corrigé

Le bouton reste visible dans les cases des séries variables en For time, en EMOM et en Death by. La correction proposée, si Hermann la demande : appliquer à `failureAvailable` la même règle que pour la Cible commune.

## À vérifier sur iPhone

For time, séries variables (« Tours ») : toucher une case Cible. Le bouton « À l'échec » est aujourd'hui présent.

## Fichiers modifiés

Ce rapport.

## Commit final et état Git

Voir le commit qui contient ce rapport, sur `feat/formats-presentation-champs`.
