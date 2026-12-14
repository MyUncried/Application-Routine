# Mission CHARGE-ENTETE-ANNULATION — retour à l'état antérieur

- **Objectif** : Hermann (14/12/2026, 15:58) : « Remets les écrans comme ils étaient » — la proposition Avec / Sans dans l'en-tête de Charge était une réflexion, pas une demande de changement.
- **Branche / commit de départ** : `docs/planification-grille-creneaux` / `53be4c723`.
- **Traité** : Figma, libellés Avec / Sans retirés (13 écrans) et ligne Charge Avec / Sans recréée sur les 3 écrans Progression (positions relevées identiques à l'état d'avant) ; documentation, `git revert` des commits `3ed50f7ce` et `53be4c723` (D-639, prompt, INDEX, rapport CHARGE-ENTETE retirés).
- **Preuves et tests** : relecture structurelle Figma ; aucun test applicable. Rendu non vérifié visuellement.
- **Hors périmètre** : aucun changement de conception ; la réflexion sur la colonne Charge reste ouverte (aucune décision).
- **Commit final / état Git** : commit `92a4ec8bd` (reverts `ea2a0af93`, `72239473a`), arbre propre.
