# Claude Code — « Suivant » doit terminer la série, pas l'exercice (exercice libre, séries en répétitions) — 04/12/2026

Mission : correction de conformité, classe A. Règle applicable : **RM-059** (`docs/Specifications-fonctionnelles/10 – Processus métier et règles métier transverses.md`) : « Suivant termine normalement toute Série en Répétitions et toute Série à cible À l'échec, y compris en Durée, sans confirmation de fin. » Branche `docs/planification-grille-creneaux` à lire sans la fusionner ; lis `docs/AGENTS.md` et `CLAUDE.md`. Commit dédié, sans fusion.

Constat de recette (Hermann, 04/12/2026) : dans un **exercice libre à plusieurs séries en répétitions**, un appui sur « Suivant » fait passer à l'**exercice suivant** au lieu de la **série suivante**. La conception est confirmée : « Suivant » termine la série ; après la série viennent la pause, puis la série suivante ; l'exercice suivant n'arrive qu'après la dernière série. Aucune décision à prendre, aucune règle à changer.

À faire :
1. Reproduire d'abord : exercice libre, 3 séries en répétitions, hors format. Vérifier si l'écart existe aussi avec : séries variables, côté « de chaque côté », exercice dans un circuit, dernier exercice de la séance. Consigner dans le rapport les cas qui échouent et ceux qui passent.
2. Trouver la cause dans le moteur d'exécution (ne pas deviner) et la corriger à cet endroit, en suivant le développement du plan existant (`planExpansion.ts` : une étape par série et par côté).
3. « Suivant » après la dernière série d'un exercice passe à l'étape suivante du plan comme avant (récupération, exercice suivant, point d'arrêt, fin).
4. Le chemin pour quitter un exercice sans finir ses séries reste Pause puis l'abandon de l'exercice : inchangé.

Baseline gelée :
- PRESERVE : tous les formats (Death by, AMRAP, For time, EMOM, Tabata et autres), les règles de « Passer » (D-623, D-624), la pause entre les séries, les calculs et le stockage des résultats, le moteur de développement du plan, l'accessibilité existante.
- CHANGE : l'enchaînement série → série suivante sur « Suivant » dans l'exercice libre en répétitions (et les cas identiques que la reproduction révèle).
- FORBIDDEN : changer une règle, toucher aux formats, réécrire les tests en masse. Tout besoin hors périmètre → `SCOPE_EXPANSION_REQUIRED`.

Tests : exercice libre 3 séries en répétitions : « Suivant » enchaîne S1 → pause → S2 → pause → S3, puis l'élément suivant ; séries variables ; avec côtés ; en circuit ; dernier exercice de la séance. Test de non-régression : « Suivant » en séries à cible « À l'échec » ; un exercice à une seule série passe à l'élément suivant. Une suite verte ne remplace pas la validation sur iPhone.

Livraison : rapport de mission dans `.github/orchestration/reports/` (cause démontrée, PRESERVE / CHANGE / FORBIDDEN, commit, état Git). Synchronisation code / documentation : classe A, la règle citée est RM-059, aucun document à modifier. À vérifier sur iPhone : exercice libre à 3 séries en répétitions, trois appuis sur « Suivant » = trois séries, puis exercice suivant.

---

# Texte à coller dans le cahier de recette

**Exécution — « Suivant » passe à l'exercice suivant au lieu de la série suivante (RM-059)**

Problème : dans un exercice libre à plusieurs séries en répétitions, « Suivant » saute à l'exercice suivant.

Correction : « Suivant » termine la série en cours (pause, puis série suivante) ; l'exercice suivant n'arrive qu'après la dernière série.

Détail : règle RM-059 du chapitre 10 ; consignes dans `docs/PROMPT-CLAUDE-CODE-SUIVANT-SERIE-EXERCICE-LIBRE-2026-12-04.md`.
