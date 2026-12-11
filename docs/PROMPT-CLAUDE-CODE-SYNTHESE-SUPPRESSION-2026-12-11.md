# Claude Code — Synthèse : suppression d'une exécution (D-636, 11/12/2026)

Branche de travail : `feat/formats-presentation-champs` (ne fusionne pas `docs/planification-grille-creneaux`). Avant de coder : `git fetch`, puis lis `git show origin/docs/planification-grille-creneaux:docs/DSF-SYNTHESE-SUPPRESSION-EXECUTION-2026-12-11.md` et la section D-636 du registre (ch. 07) de cette branche. « D-636 » est un numéro provisoire : enregistre la décision sous le prochain numéro libre de ta branche.

## Mission
Ajouter, sur l'écran de synthèse d'une exécution (Séance terminée, partielle, arrêtée ; exercice lancé seul), la suppression de l'exécution.

## Règles
1. **Icône corbeille** en haut à droite de la fenêtre de synthèse (dans le cadre), traits fins blancs (1,25 px), 24 × 24, centrée dans un cercle de 40 px ; marges de 16 px en haut et à droite mesurées sur le cercle. Cercle : blanc à 20 % sur le cadre coloré de la Séance ; gris foncé (~85 %) sur un cadre clair (exercice lancé seul). Zone de toucher ≥ 44 pt. Écrans de référence : les cinq « Synthèse de séance » (`1992:8718`, `13441:48061`, `13441:48253`, `13461:27870`, `13512:1329`). Pas d'écran dédié pour l'exercice lancé seul : appliquer la même règle.
2. **Confirmation par l'alerte native du système** (`Alert`, pas de modale de l'application) : titre « Supprimer cette exécution ? Rien ne sera enregistré. », actions « Annuler » et « Supprimer » (style destructif, rouge).
3. **Effet de Supprimer :** rien n'est enregistré (ni historique, ni statistiques, ni valeurs de référence pour la prochaine exécution, aucune donnée dérivée) ; la Séance n'est **pas** marquée comme exécutée et reste « à faire » ; retour au contexte appelant (même destination qu'après Enregistrer).
4. **Sorties :** la fenêtre n'a pas de croix de fermeture ; les seules sorties sont « Enregistrer » et « Supprimer ». Désactiver le balayage vers le bas et le retour système (Android) sur cet écran.
5. Si l'exécution a déjà écrit des données avant la synthèse (brouillon, instantané), les purger à la suppression ; ne rien écrire avant « Enregistrer ».

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : bouton « Enregistrer », exigence du Ressenti (RM-078), Commentaire, structure du cadre, comportement hors synthèse.
- CHANGE : en-tête de la fenêtre de synthèse (icône), logique de suppression, désactivation des sorties implicites.
- FORBIDDEN : nouvelle modale applicative, ajout d'un bouton « Fermer », régression sur l'enregistrement, toute modification hors de l'écran de synthèse.

## Tests
Suppression depuis chaque variante (terminée, partielle, arrêtée, exercice seul) : aucune donnée en base, Séance toujours « à faire », prochaine exécution sans valeur de référence issue de l'exécution supprimée ; Annuler garde l'écran intact ; pas de sortie par balayage / retour système ; l'icône utilise l'alerte native.
À vérifier sur iPhone : alerte native, blocage du balayage, rendu du cercle sur chaque couleur de cadre.

## Livraison
Synchronisation code / documentation (classe B, déjà documentée sur la branche docs : DSF, ch. 06, 07, 10, 13). Rapport de mission dans `.github/orchestration/reports/`, commit, push, puis chemin du rapport, hash, état Git et résultats des tests.
