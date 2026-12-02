# Mission 2026-12-02 — Buy-in joué une seule fois, For time « à la suite » (documentation, D-626)

- **Objectif** : consigner les décisions de Hermann du 02/12/2026 répondant aux questions de Claude Code sur le Format conteneur (buy-in/buy-out, For time « à la suite », AMRAP à un bloc, identifiant).
- **Branche / commit de départ** : `docs/format-objet-unique`, `5d1ad6b7`.
- **Périmètre traité** : documentation uniquement (classe B) ; aucun fichier applicatif.
- **Constats** : D-619 faisait refaire le buy-in à chaque passage, ce qui changeait le déroulé des AMRAP de N blocs migrés ; la sortie du buy-in/buy-out en exercices libres leur ferait perdre le chrono (recette T13, R7 du moteur d'exécution).
- **Preuves et tests** : aucun test applicable ; ancres de texte vérifiées par assertion avant annotation.
- **Hypothèses non démontrées** : le total des séries d'un mouvement For time « à la suite » est équivalent au déroulé d'origine (pas d'arrêt par série) ; à confirmer par la liste des séances non migrables.
- **Modifications** : registre D-626 ; annotations datées de D-619 et D-625 (2), (4) ; deux annotations dans `docs/KODJO-Formats-entrainement-2026-11-02.md` (texte d'origine conservé).
- **Non corrigé / hors périmètre** : chapitres 04, 10 (FMT-26, FMT-30/31), 12 et 13 (contrats d'écran buy-in) non retouchés, compatibles pour le buy-in unique ; réécriture du FMT-30/31 pour le For time dans le lot du Format objet ; Figma et code non modifiés.
- **À vérifier sur appareil réel** : sans objet.
- **Fichiers modifiés** : `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`, `docs/KODJO-Formats-entrainement-2026-11-02.md`, ce rapport.
- **Commit final / état Git** : commit contenant ce rapport (hash communiqué dans la réponse).
