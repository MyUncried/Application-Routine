# Mission PLANIF-PENDANT-JUSQUAU — lignes liées « Pendant » et « Jusqu’au »

- **Identifiant / objectif** : PLANIF-PENDANT-JUSQUAU (14/12/2026). Rétablir dans « Planifier une séance — Format en lignes » les deux bornes de fin liées (Hermann : « on ne connaît plus la date de fin quand on sélectionne Pendant »).
- **Branche / commit de départ** : `docs/planification-grille-creneaux` / `d900faa9e`.
- **Périmètre demandé** : écran de planification de séance, ligne Fin, état « Pendant ».
- **Périmètre traité** : les cinq écrans « Format en lignes » dans Figma ; registre des décisions ; prompt Claude Code. Aucun fichier applicatif.
- **Constats** : la ligne « Fin » unique avec sélecteur segmenté ne montrait qu'une borne à la fois ; l'état « Pendant » n'avait jamais été dessiné. Règles existantes : D-520, RM-047a, RM-257 (classe A).
- **Preuves et tests** : relecture structurelle des nœuds Figma (positions, textes, séparateurs). Aucun test applicable (documentation et Figma uniquement). Rendu non vérifié visuellement.
- **Hypothèses non démontrées** : unité de « Pendant » = unité de la Répétition ; comptage inclusif en jours : validé par Hermann le 14/12/2026 (registre point 4).
- **Modifications** : Figma (deux lignes, écran « Pendant déplié » intercalé, rangée décalée de 482, date d'exemple 11 oct. 2026) ; registre ; INDEX ; prompt.
- **Non corrigé / hors périmètre** : écran « Routine d’un programme avec paliers » (ancien format, non touché) ; aucun.
- **À vérifier sur appareil réel** : conversion immédiate dans les deux sens, ligne dépliée comprise.
- **Fichiers modifiés** : registre ch07, `docs/INDEX.md`, `docs/PROMPT-CLAUDE-CODE-PLANIF-PENDANT-JUSQUAU-2026-12-14.md`, ce rapport.
- **Commit final / état Git** : commit `97eb13ede`, branche `docs/planification-grille-creneaux`, arbre propre après commit.
