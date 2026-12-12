# 2026-12-12 — Option Durée refusée : suppression du message (D-685)

- **Objectif** : demande de Hermann du 12/12/2026 : « For Time : Supprime le texte "au moins un exercice reste en répétition..." qui se trouve sous autres paramètres. C'est valable pour tous les formats qui afficheraient ce type de message. »
- **Branche / départ** : `feat/formats-presentation-champs`, départ 95d9e7f89.
- **Périmètre demandé** : le message `lastRepetitionsLocked` affiché sous les cadres, dans tous les formats.
- **Périmètre traité** :
  - feuille « Paramètres d’exécution » (`ExecutionParametersSheet`) : message sous les cadres retiré, l’option Durée reste grisée ;
  - page du format (`FormatModelScreen`) : même message sous le tableau (AMRAP, For time) retiré.
- **Inchangé** : l’alerte native quand un choix refusé est tenté (`Alert.alert`), l’erreur bloquante « boucle sans Répétitions », le message « Max » (D-531), qui est un autre message.
- **Synchronisation code / documentation** : classe B. Nouvelle section D-685 au registre (ch07). Ont été annotées `[… — remplacé]` : la règle du 05/11 dans le ch07, dans le ch13 et dans `KODJO-Formats-entrainement-2026-11-02.md`.
- **Tests**
  - `tsc` est propre.
  - `ExecutionParametersSheet.format0711` et `FormatModelScreen.c3` (`--maxWorkers=2`) : 56 passés, 32 ignorés, 0 échec. Trois attentes ont été mises à jour, avec annotation.
  - Aucune comparaison historique n’a été faite : il s’agit d’une suppression demandée, pas d’une régression.
- **À vérifier sur iPhone** : For time et AMRAP, dernier exercice en Répétitions ; Durée grisée, aucun texte sous les cadres.
- **Hors périmètre, non commité** : la sélection multiple de l’exercice libre (demande du 11/12) est en cours dans l’arbre de travail. Deux tests d’intégration de `CompositionMovementFlow` restent à analyser.
- **Fichiers** : `ExecutionParametersSheet.tsx`, `FormatModelScreen.tsx`, les deux tests, le ch07, le ch13, `KODJO-Formats-entrainement-2026-11-02.md`, ce rapport.
