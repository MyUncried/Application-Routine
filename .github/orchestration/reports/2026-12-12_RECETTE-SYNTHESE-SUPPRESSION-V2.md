# 2026-12-12 — RECETTE-SYNTHESE-SUPPRESSION-V2

## Mission

- **Identifiant :** contre-recette du cahier, ligne n° 427 `r1112-synthese-suppression` v2, KO.
- **Objectif :** supprimer l'écran blanc qui s'affiche entre la synthèse et l'Agenda ou le Catalogue après « Supprimer ».
- **Demande de Hermann (12/12/2026) :** « Problème : Un écran blanc s'affiche d'abord entre les deux écrans. Je veux que tu m'explique quel est cet écran, et qu'on transit directement vers le catalogue, ou l'agenda ».
- **Branche :** `feat/formats-presentation-champs`.
- **Commit de départ :** `2b3d537b3`.
- **Dossier de travail :** `C:\Dev\KODJO-FORMATS-CHAMPS` (nouveau worktree, avec une jonction `node_modules`). `C:\Dev\KODJO-DISTANCE` a été basculé sur `programmes/lot-2-bornage-20261211` par une autre session ; je ne l'ai pas modifié.

## Périmètre

- **Demandé :** sortie après « Supprimer » depuis la synthèse.
- **Traité :** le même périmètre. La sortie après « Enregistrer » n'est pas modifiée.

## Constats

### Quel est l'écran blanc

C'est le cadre d'attente de l'écran d'exécution : bouton Retour et nom de la séance, sans contenu. Le code le rend quand aucune Exécution n'est active et qu'aucun écran « Avant la séance » n'est affiché (`ExecutionScreen.tsx`, branche « avant le démarrage »).

### Pourquoi il apparaissait

La correction du 11/12 (`b85498d64`) enchaînait trois étapes :

1. fondu de la synthèse ;
2. `service.release()`, qui remet l'Exécution active à `null` ;
3. `router.back()`.

La route `execution` est une modale plein écran (`animation: "fade"`). Pendant son fondu de fermeture, l'écran est encore monté. Il se redessinait donc sans Exécution, c'est-à-dire avec le cadre d'attente : l'écran blanc portant le nom de la séance.

### Pourquoi le test du 11/12 ne l'avait pas vu

Ce test lisait l'écran au moment exact de l'appel à `router.back()`, avant le nouveau rendu de React. Il ne vérifiait pas ce qui reste affiché pendant la fermeture.

## Modifications

Fichier `src/features/execution/ExecutionScreen.tsx` :

- `leave` ne libère plus l'Exécution. Il ferme seulement la modale : `router.back()`, ou l'accueil s'il n'y a pas d'historique.
- Nouvel effet au démontage : libère l'Exécution si elle est terminée. Une séance en cours reste reprenable.
- « Supprimer » appelle `leave()` directement, sans fondu préalable de la synthèse. Le fondu de fermeture de la modale retire la synthèse et découvre l'écran de départ.

Les anciennes formulations sont conservées en commentaire et annotées « remplacé ».

## Synchronisation code / documentation

- **Classe A.** La règle D-683 demandait déjà un « retour direct à l'écran de départ, la synthèse restant affichée jusqu'à la sortie ». Le code la rejoint.
- **Registre (ch. 07, D-683) :** ajout d'une ligne « Contre-recette du 12/12/2026 » avec la cause et la correction.

## Preuves et tests

Test modifié : `ExecutionScreen.suppressionSynthese.test.tsx`. Après le retour, tant que l'écran est monté, la synthèse reste affichée ; ni `execution-screen` ni `execution-back` n'apparaissent. L'Exécution est libérée au démontage.

| Contrôle | Résultat |
| --- | --- |
| Test « Catalogue » avec la correction retirée | échoue (`Unable to find an element with testID: end-session-COMPLETED`) |
| Même test avec la correction | passe |
| `suppressionSynthese` + `ExecutionScreen.chain` | 19/19 |
| `beforeSession.d577`, `endSession.*`, `arretCompteARebours`, `pre10` | passent |
| `tsc --noEmit` | sans erreur |

Un premier essai faisait échouer un test de `ExecutionScreen.chain` : le démontage d'un écran en cours ajoutait un appel à `release()`, sans effet mais compté par le test. La libération au démontage est maintenant limitée aux Exécutions terminées, et le test passe.

## Non traité, hors périmètre

- **Sortie après « Enregistrer » :** `close` libère aussi l'Exécution avant la navigation. Le même cadre d'attente peut donc y apparaître. Hermann ne l'a pas cité, donc je n'y ai pas touché.

## À vérifier sur iPhone (Routine BMAD, Metro 8083)

Lancer une séance, atteindre la synthèse, puis Corbeille et Supprimer :

- lancée depuis l'Agenda : retour direct à l'Agenda ;
- lancée depuis le Catalogue : retour direct au Catalogue ;
- dans les deux cas, sans écran blanc portant le nom de la séance.

## Fichiers modifiés

- `src/features/execution/ExecutionScreen.tsx`
- `src/features/execution/__tests__/ExecutionScreen.suppressionSynthese.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- `.github/orchestration/reports/2026-12-12_RECETTE-SYNTHESE-SUPPRESSION-V2.md`

## Commit final et état Git

Voir le commit qui contient ce rapport, sur `feat/formats-presentation-champs`, poussé vers `origin`.
