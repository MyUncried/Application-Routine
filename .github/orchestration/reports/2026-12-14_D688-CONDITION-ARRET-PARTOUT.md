# 2026-12-14 — D688-CONDITION-ARRET-PARTOUT

## Mission

- **Demande de Hermann :** version définitive de la mission « Supprimer la ligne « Condition d'arrêt » partout ».
  - Exercice libre, AMRAP, EMOM, Death by.
  - Carte dépliée, feuille, modale, page du format.
  - Ajustement de « Résultat mesuré ».
- **Décision :** D-637 provisoire de la branche `docs/planification-grille-creneaux`, enregistrée **D-688** sur cette branche.
- **Branche :** `feat/formats-presentation-champs`.
- **Commit de départ :** `be0205a9d`, la livraison de la première version de la mission (rapport `2026-12-14_D688-SUPPRESSION-CONDITION-ARRET.md`).

## Périmètre : PRESERVE / CHANGE / FORBIDDEN

**PRESERVE** : tout ce qu'a livré `be0205a9d`.

- Ligne retirée partout.
- Cible commune visible à l'échec et commandée par le bouton du clavier.
- Donnée inchangée.
- Barre du clavier inchangée.
- Progression et Renforcement / À l'échec inchangés.
- « Résultat mesuré » lu sur les cellules.
- AMRAP en boucle de plusieurs mouvements : « À l'échec » permis (D-607 point 7).

**CHANGE**

- Registre ch. 07, section D-688 :
  - texte définitif des points (1) et (3) ;
  - doute sur EMOM et Death by levé ;
  - arbitrage de Hermann sur la règle RM-271.
- Tests : le bouton « À l'échec » est absent en EMOM et en Death by.

**FORBIDDEN** : tout changement de code applicatif. Aucun n'est nécessaire.

## Constats

1. **Points 1, 3, 4 et 5 de la mission :** déjà satisfaits par `be0205a9d`.
   - La ligne a été retirée aussi en EMOM, en Death by et sur la page du format Death by. La première version de la décision ne demandait pas ce retrait ; la version définitive le demande (« partout »).
   - Les tests de « Résultat mesuré » sont déjà là : séries à l'objectif, à l'échec, mixtes, identiques à l'échec.
2. **Point 2.** La décision justifie l'interdiction du bouton dans une boucle de plusieurs mouvements par RM-271. Or RM-271 a été remplacée pour l'AMRAP le 26/11/2026 par D-607 point 7, qui rend « À l'échec » libre dans une boucle AMRAP. J'ai posé la question à Hermann. Sa réponse : « Garde le bouton d’action à l’échec du tableau sur la carte de mouvement, retire la ligne condition d’arrêt des paramètres du mouvement ». C'est l'état actuel du code :
   - **AMRAP en boucle :** bouton présent (test `FormatModelScreen.maxD531`) ;
   - **For time :** bouton absent (`stopTarget`, pas de bouton) ;
   - **EMOM :** bouton absent (`stopTarget`) ;
   - **Death by :** bouton absent (`stopImposed`).

## Modifications réalisées

- **Registre ch. 07, section D-688** :
  - titre « … partout » ;
  - points (1) et (3) recopiés dans leur version définitive, l'ancienne version annotée « remplacé le même jour » ;
  - mention « Interprétation de Claude, à confirmer » levée ;
  - arbitrage AMRAP / RM-271 recopié textuellement.
- **`ExecutionParametersSheet.format0711.test.tsx`** : vérification que le bouton « À l'échec » est absent en EMOM (seul ou à la suite) et en Death by.

## Classement code / documentation

| Point | Classe |
| --- | --- |
| Arbitrage de Hermann | B. Il confirme D-607 point 7 et limite RM-271 au For time. |
| Tests ajoutés | A |

## Preuves et tests

| Suites | Résultat |
| --- | --- |
| `ExecutionParametersSheet.format0711`, `ExecutionParametersSheet.d688`, `FormatModelScreen.maxD531` | 48/48 |
| `tsc --noEmit` | sans erreur |
| Suites larges (291 suites) | non relancées : seuls un test et le registre changent depuis `be0205a9d` |

Suites larges lors de la livraison `be0205a9d` : 4 515 tests, 21 échecs, les mêmes qu'au commit de départ.

La recherche finale de « Condition d'arrêt » dans les écrans, refaite pour cette mission, ne trouve aucun rendu : il ne reste que des commentaires historiques et des clés de traduction non affichées.

## Hypothèses non démontrées

- Android : sans la ligne, rien ne permet de passer une Cible commune à l'échec, car le bouton n'existe que dans la barre du clavier iOS. Hors périmètre.

## Éléments non corrigés ou hors périmètre

- Échecs préexistants de la suite large (21).

## À vérifier sur iPhone (Routine BMAD)

1. Les lignes 435 et 436 du cahier.
2. EMOM et Death by : pas de bouton « À l'échec » dans la barre du clavier de la valeur de la série.
3. AMRAP à deux mouvements en boucle : le bouton « À l'échec » est présent.

## Fichiers modifiés

- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- `src/features/activities/__tests__/ExecutionParametersSheet.format0711.test.tsx`
- ce rapport

## Commit final et état Git

Voir le commit qui contient ce rapport, poussé sur `origin/feat/formats-presentation-champs`, puis fusionné dans `integration/fortime-programmes-20261211`.
