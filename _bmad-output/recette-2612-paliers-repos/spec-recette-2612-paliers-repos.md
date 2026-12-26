# Recette du 26/12/2026 — Planification suivie et repos « Autre » en cycles (branche `fix/recette-2612-paliers-repos`)

Base : `origin/integration/fortime-programmes-20261211` @ `7fa6290f5`.

| Ligne | Demande de Hermann (verbatim) | Comportement | Classe |
|---|---|---|---|
| r2512-repetition-jours | « Si Répétition est sélectionné, "Grille des séances" est toujours sélectionné. "Grille des séances" ne peut pas être désélectionné si Répétition est sélectionné. "Grille des séances" peut être sélectionné seul, sans Répétition. » | « Paramètres suivis » : Répétition cochée → Grille des séances cochée et verrouillée (case désactivée) ; Répétition décochée → Grille inchangée, décochable seule ; Grille seule possible. Un choix enregistré « Répétition sans Grille » (avant cette règle) est relu avec la Grille suivie. | B — remplace la règle I du 25/12/2026 (« chacune se décoche ensuite seule ») |
| cycles-repos-perso-v3 | « la roulette propose les deux unités et toutes les valeurs possible. » | Aucun changement de comportement : le parcours exact de la ligne (« Ajouter un repos », Intégrés, « Autre ») donne déjà, en test, jours seuls et multiples de 10. Test de non-régression ajouté. | A — D-711 précisé le 25/12/2026 |

## Synchronisation code / documentation

- Règle I (25/12/2026) : n'existait que dans le patch préparé du registre (`_bmad-output/recette-2512-paliers/integration-documentaire-registre.patch`,
  non appliqué) et dans `spec-recette-2512-paliers.md` : annotées `[Remplacé le 26/12/2026 …]`, texte d'origine conservé.
- Patch : `git apply --cached --check` sur un index temporaire de `f8dd2f340` (sa base) : OK. Il ne s'applique pas à la tête actuelle de
  `origin/docs/programmes-paliers-reconciliation-20261210` (`8a200e84e`) — déjà le cas avant cette mission (le registre a avancé) : à reprendre
  lors de l'intégration documentaire. **Préparé, non appliqué.**
