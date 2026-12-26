# Inventaire et nettoyage de C:\dev — rapport d'état (mission bloquée)

- **Identifiant / objectif** : INVENTAIRE_C_DEV — recenser les répertoires volumineux de `C:\dev` et identifier ceux à supprimer.
- **Départ** : branche `claude/ecstatic-allen-k6j659`, commit `a8f26feb5e06899daf72fdf7cc95ed5a748353a3`.
- **Périmètre demandé** : `C:\dev` sur l'ordinateur de l'utilisateur.
- **Périmètre traité** : recherche des chemins `C:\dev\...` cités dans le dépôt ; aucun dossier de l'ordinateur n'a été examiné.
- **Constats** : la session cloud n'a accès à aucun dossier de l'ordinateur. Le dépôt cite de nombreux dossiers (`kodjo-r26-*`, `kodjo-r27-*`, `kodjo-r28-*`, `kodjo-bmad-pre*`, `pre10*`, etc.).
- **Preuves** : liste des dossiers partagés vide ; `git grep` des chemins `C:\dev`. Tests : aucun applicable.
- **Hypothèses non démontrées** : ces dossiers existent encore ; ce sont des worktrees de `C:\dev\Application-Routine` ; ils sont supprimables.
- **Modifications réalisées** : ce rapport seulement. Aucune suppression.
- **Non traité** : tailles, état Git de chaque dossier, commits non poussés, suppression.
- **Reste à vérifier sur l'ordinateur** : inventaire en lecture seule par une session locale (proposée, non démarrée), puis accord explicite sur une liste nommée avant toute suppression.
- **Fichiers modifiés** : ce rapport.
- **Commit final / état Git** : commit contenant ce fichier ; hash et état communiqués dans la conversation.
