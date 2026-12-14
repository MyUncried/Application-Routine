# 2026-12-14 — DIAG-BOUTON-ECHEC-PAR-FORMAT

## Mission

- **Question de Hermann :** « « À l'échec » du clavier reste donc présent en AMRAP et en exercice libre. Il est absent en EMOM et en For time. C'est bien ce qui est codé ? »
- **Type :** diagnostic, puis correction demandée par Hermann (voir « Correction (D-637 (2a)) »).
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

## Non corrigé (à l'issue du diagnostic)

Le bouton reste visible dans les cases des séries variables en For time, en EMOM et en Death by. La correction proposée, si Hermann la demande : appliquer à `failureAvailable` la même règle que pour la Cible commune.

## À vérifier sur iPhone

For time, séries variables (« Tours ») : toucher une case Cible. Le bouton « À l'échec » est aujourd'hui présent.

## Fichiers modifiés

Ce rapport.

## Commit final et état Git

Voir le commit qui contient ce rapport, sur `feat/formats-presentation-champs`.

## Correction (D-637 (2a))

- **Demande de Hermann :** « Oui : retire le bouton « À l'échec » des cases Cible des séries variables en For time, EMOM et Death by. Applique aux séries variables la même règle qu'aux séries identiques : bouton présent en exercice libre et en AMRAP (y compris en boucle multi-mouvements, D-607 point 7), absent en For time, EMOM et Death by. […] Ne touche à rien d'autre. »
- **Commit de départ :** `0146c6edf`.

### PRESERVE / CHANGE / FORBIDDEN

| | Contenu |
| --- | --- |
| **PRESERVE** | Exercice libre et AMRAP : comportement actuel. Départ rapide (Progression, Renforcement / À l'échec) et sa cellule « à l'échec ». Séries identiques. Barre du clavier : ordre et composition. |
| **CHANGE** | Bouton « À l'échec » des cases Cible des séries variables, absent en For time, EMOM et Death by. |
| **FORBIDDEN** | Tout autre changement. |

### Modifications réalisées

- **`ExecutionParametersSheet.tsx`** : nouvelle règle `cellFailureAllowed`, la même que pour la Cible commune :
  - absent en For time (`forTimeSheet`) ;
  - absent quand la condition est imposée (`stopTarget` en For time et en EMOM, `stopImposed` en Death by) ;
  - aucun filtre en départ rapide.

  Le bouton de la barre des cases Cible n'est affiché que si cette règle l'autorise. `useSheetKeyboard.ts` n'est pas modifié.
- **`ExecutionParametersSheet.format0711.test.tsx`** : 5 tests sur la présence du bouton dans une case Cible de séries variables.
  - absent : For time seul, For time en boucle, EMOM, Death by ;
  - présent : AMRAP en boucle de plusieurs mouvements.
- **Registre ch. 07, section D-688** : point (2a) recopié, avec l'ancienne formulation annotée « remplacé ».

### Classement code / documentation

Classe B : demande explicite de Hermann.

### Tests

- 5 nouveaux tests, tous passent.
- **Suites larges** (`src/features/activities`, `src/features/sessions`, `src/shared/i18n`, `src/domain/activities`) : 292 suites, 4 520 tests, 4 459 passent, 40 ignorés, **21 échecs, exactement les mêmes qu'au commit de départ de D-688**. Aucun nouvel échec, aucun échec disparu (comparaison nom par nom).
- `tsc --noEmit` : sans erreur.

### À vérifier sur iPhone

1. For time, modale d'un mouvement en séries variables (« Tours ») : toucher une case Cible. Pas de bouton « À l'échec ».
2. AMRAP, mouvement d'une boucle de deux mouvements, en séries variables : le bouton est présent.
3. Exercice libre en séries variables : le bouton est présent, comme avant.

### Fichiers modifiés

- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/activities/__tests__/ExecutionParametersSheet.format0711.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

### Commit final et état Git

Voir le commit qui contient cette section, poussé sur `origin/feat/formats-presentation-champs`, puis fusionné dans `integration/fortime-programmes-20261211`.
