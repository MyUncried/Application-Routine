# Revue indépendante R1 — Spike Distance/GPS — Issue #465 — 2026-12-05

Verdict de fond : PLAN_APPROVED, périmètre expérimental uniquement. Plan initial : commentaire 7435604515 ; revue R0 : 7435718942 ; delta R1 : 7435797225. L'approbation opposable du contexte d'écriture est publiée séparément dans l'Issue, après vérification du HEAD documentaire résultant.

## Contrôle direct GitHub
- Baseline applicative et main vérifiées : 55131e268337d94cc328985a91a5ed0adba837b9.
- HEAD examiné : 27a1511da818def65425076400c3bf85bb32fdbd. Branche spike/distance-gps-20261204.
- Comparaison baseline..HEAD : ahead 4, behind 0, uniquement les deux rapports de plan et de revue. Comparaison bf3db05f..HEAD : un commit, 7 lignes ajoutées au rapport de plan, aucun code. Pas de divergence constatée sur le dépôt distant.
- Sources de décision : Issue #465, plan initial, delta R1 et revue R0 ; aucun nouvel arbitrage produit. Protocole V1.3 relu au HEAD examiné.
- Mode CLOUD, écrivain désigné pour la phase suivante : Claude Code, session existante 01CHGR5RKQUbYjdGNcA8K9zj (identifiant dans les commits). Aucun autre écrivain applicatif. Propreté du worktree de Claude : NON VÉRIFIABLE directement ; contrôle obligatoire de l'acteur avant écriture.

## Fermeture des constats
F1 CONFORME AU NIVEAU PLAN — garde de Pause et releaseExecutionAudio limitée au spike et à l'exécution GPS active, libération à l'arrêt, observation sans rattrapage. Vérifié contre ExecutionScreen.tsx l.300-342 ; ExecutionService.ts l.274-325 (pulse, fraîcheur et programmation anticipée), SessionServiceProvider.tsx l.254-294 (points d'accroche onSignal/onScheduleSignal).
F2 CONFORME AU NIVEAU PLAN — séance de recette et rôles explicites CIBLE / COMPLÉMENTAIRE / ÉCHEC_DÉCLARÉ, pas d'action pour exercice non configuré. Commande ciblée protégée par clé/tentative et identité d'exécution. kernel.ts l.930-946 confirme priorité de commande à égalité selon la règle générique. Test auto-NEXT dans les formats spécialisés exclu : limite explicite du spike, pas de preuve de compatibilité complète.
F3 CONFORME AU NIVEAU PLAN — acquisition/réception séparées, fenêtres de travail, exclusion des points tardifs, rupture d'ancrage et génération, préacquisition sans cumul, file de traitement et contrôle avant NEXT, absence de nouvelle tentative automatique en cas d'échec. systemClock.ts confirme Date.now(). Tests aux frontières prévus.
F4 CONFORME AU NIVEAU PLAN — runtime hors React, service vivant inscrit, nettoyage des tâches orphelines, sérialisation start/stop, permissions et précision, arrêt forcé/reprise en mode incomplet, tests prévus.

Compléments de qualification : cinq variantes contrôlées ; garde d'accès au diagnostic ; recette autonome hors Metro avec identifiant séparé et OTA désactivées ; export métriques sans coordonnées ; mesure indépendante et latences distinguées ; versions via expo install et lockfile. La matrice native déclarée par Claude (~57.0.13) n'a pas été vérifiée sur son node_modules ; contrôle à l'installation, pas de pin manuel.

## Périmètre et précautions d'exécution
Approuver le plan initial tel que modifié par R1, uniquement fichiers et tests listés, configuration expérimentale, instrumentation et rapports. Extension à SessionServiceProvider.tsx autorisée pour observation sans altération de la délégation. Mesurer les intervalles sans pulse et les signaux réellement manquants séparément : un trou >1,5 s n'est pas à lui seul un nombre de bips perdus ; émission/programmation n'est pas preuve d'audibilité. Ne pas ajouter de rattrapage. Pas de changement des règles produit, du moteur, de SQLite, de Figma, ni fusion dans main. Toute extension substantielle requiert nouvelle revue.
AC01–AC10 : couverts par le plan au niveau des critères et tests prévus, non démontrés en exécution. Seuils numériques expérimentaux, non normes produit. Android non testé physiquement. Build EAS et signature sur initiative du propriétaire uniquement (aucun coût engagé par Claude). Préserver le moteur et les autres variantes, vérifier l'isolation native et la collecte limitée. Aucun changement de règle sur arrière-plan hors spike.

## Tests / preuves / suite
Aucun test exécuté : revue de plan, aucun code applicatif. Faisabilité GPS, transitions et signaux écran verrouillé : NON VÉRIFIABLE avant prototype et recette physique. Contrôle Figma non applicable à ce spike technique. Rapport de revue créé seul sur la branche dédiée, aucune fusion. HEAD autorisé précis communiqué dans l'Issue après publication du rapport. Après implémentation : rapport obligatoire et IMPLEMENTATION_READY_FOR_REVIEW, puis revue indépendante et recette iPhone. Aucun déploiement ni fermeture du chantier à ce stade.