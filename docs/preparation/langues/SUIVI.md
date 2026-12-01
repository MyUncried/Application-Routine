# Chantier « Gestion des langues » — suivi

Point d'entrée unique pour savoir où en est le chantier. Mis à jour à chaque étape. Plan général : `PLAN-GESTION-DES-LANGUES-2026-11-23.md` ; règles : chapitre 07, « Gestion des langues — décisions de Hermann du 23/11/2026 ».

Branche : `claude/exciting-lovelace-iyn2wf`. J1 (sauf la section « Langue et unités ») est fusionné dans `main` par la consolidation du 24/11 (PR #451).

| Étape | État | Prochaine action | Qui |
|---|---|---|---|
| Définition (D0) | ✅ Fait (`5117ee0`) | — | — |
| T1 — Textes sortis du code | ✅ Développé (`d07e434`) ; recette reportée à J1 (option A) | Recette avec J1 | Hermann |
| **J1 — KODJO en anglais** | 🟢 Développé, ligne Langue comprise (24/11) | 1) Revoir les choix de traduction à valider (rapport J1) ; 2) recette en ligne https://claude.ai/artifact/DuHe2KXyGdgFJBGtaYsgLs (build EAS fait le 24/11) ; 3) ✅ ligne Langue faite le 24/11 (Préférences, D-569) ; Unité de charge avec J3 | Hermann, puis Claude |
| J1.8 — Écrans de la fusion (Programmes, Planification, Confidentialité, rappels, catégories) | 🟢 Développé le 24/11 | Recette cas 19–25 du cahier J1 | Hermann |
| J2 — Phrase de synthèse simplifiée | ⏳ À faire | Proposer la phrase simplifiée | Claude |
| J3 — Unité kg / lb | 🟡 Plan proposé (24/11, `J3-PLAN-UNITE-DE-CHARGE-2026-11-24.md`, branche `feat/unite-charge-20261124`) ; U1 (grille de pas), U2, U4, U5 décidés | Implémentation (plan tranché le 24/11) | Claude |
| J4 — Contenus KODJO traduits | ⏳ Bloqué | Répondre à A3 ; préciser les fiches multilingues (règle 11, ch. 07) | Hermann |
| J5 — ES, IT, PT-BR, DE | ⏳ À faire | Organiser la relecture native | Hermann |

## Questions ouvertes

| # | Question | Bloque |
|---|---|---|
| A3 | « ou seulement en anglais » : a) aucune traduction des contenus utilisateur, b) version anglaise saisie par l'utilisateur, c) traduction automatique | J4 |
| J1-1 | ✅ Glossaire validé le 23/11 (feuille https://claude.ai/artifact/2WfKJwKQAv5Ru7ewYsWE4g) | — |
| J1-2 | ✅ Accord du 23/11 pour modifier `visualAssets.test` | — |
| J1-3 | ✅ Remplacé par D-569 : Langue et Unité dans Profil › Préférences, Figma « Profil — Préférences » `1992:684` | — |
| J1-4 | Choix de traduction à valider (liste dans `.github/orchestration/reports/2026-11-23_LANGUES-J1-IMPLEMENTATION.md`) | — (corrigeables après recette) |
| — | ✅ Fusion dans `main` (PR #451, 24/11) ; recette J1 sur la version fusionnée (nouveau build) | — |
