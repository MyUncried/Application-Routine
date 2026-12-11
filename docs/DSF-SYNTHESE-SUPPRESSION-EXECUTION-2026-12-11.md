# DSF — Synthèse : suppression d'une exécution

Date : 11/12/2026 — décision D-636 (registre, ch07 ; numéro provisoire, renuméroté à la fusion). Écrans Figma : les cinq « Synthèse de séance » (Terminée — Évaluation initiale ; Partielle ; Arrêtée ; Terminée — Valeurs par série ; Terminée — AMRAP — Proposition valeurs à vérifier). Rendu non vérifié visuellement (contrôle géométrique seul).

## 1. Règle fonctionnelle

Depuis l'écran de synthèse d'une exécution (Séance terminée, partielle ou arrêtée ; exercice lancé seul), l'utilisateur peut **supprimer l'exécution** :
- rien n'est enregistré : ni historique, ni statistiques, ni valeurs de référence pour la prochaine exécution ;
- la Séance n'est pas marquée comme exécutée : elle reste « à faire » ;
- aucune donnée dérivée ne subsiste.

## 2. Présentation

- Icône corbeille en haut à droite de la fenêtre de synthèse (dans le cadre), traits fins blancs de 1,25 px, 24 × 24, centrée dans un fond circulaire de 40 px.
- Fond circulaire : blanc à 20 % d'opacité sur le cadre coloré de la Séance ; sur un cadre clair, gris foncé (≈ 85 %).
- Marges de 16 px en haut et à droite, mesurées sur le cercle.
- Pas sur le bouton « Enregistrer » (risque de toucher accidentel).

## 3. Confirmation et sorties

- Confirmation par l'alerte native du système (aucune modale de l'application) : « Supprimer cette exécution ? Rien ne sera enregistré. » ; actions « Annuler » et « Supprimer » (rouge). Cas standard iOS, non dessiné.
- La fenêtre n'a pas de croix de fermeture : les seules sorties sont « Enregistrer » et « Supprimer ». Le balayage vers le bas et le retour système sont désactivés.
- Après suppression : retour au contexte appelant (même destination qu'après Enregistrer), la Séance restant « à faire ».

## 4. Écrans

Les deux anciens écrans « Synthèse d'exécution » ont été supprimés le 11/12/2026 ; la règle s'applique à la Synthèse d'Exécution directe sans écran dédié (contrat CE-T03-14).
