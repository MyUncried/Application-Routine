# KODJO — Nettoyage des instructions actives : BMAD

Date : 11/12/2026. Mission demandée par Hermann : corriger dans le dépôt les références résiduelles aux anciens protocoles, abandonnés au profit de BMAD.

## Référentiel et périmètre

- Dépôt : MyUncried/Application-Routine.
- Baseline : main@`a8f26feb5e06899daf72fdf7cc95ed5a748353a3`.
- Branche dédiée : `docs/bmad-nettoyage-instructions-20261211`.
- Instruction utilisateur : BMAD est le cadre de développement ; ne pas convertir ni réintroduire V1.3/VNext.
- Le plan directeur Programmes approuvé en R4 n'est pas modifié ; aucune nouvelle revue de sa conception.

Contrôle direct de CLAUDE.md, docs/AGENTS.md, .claude/rules, .claude/settings.json, des modèles GitHub et recherche des références à AI_ORCHESTRATION.md. Le dépôt contient les artefacts _bmad-output ; la configuration BMAD locale n'est pas accessible à cette revue distante. La règle permanente de synchronisation code/documentation indique que des surcharges BMAD locales existent hors versionnement.

## Modifications

| Fichier | Modification | Commit |
|---|---|---|
| CLAUDE.md | Retrait des imports des deux anciens protocoles et de la section de diagnostic VNext ; BMAD explicitement identifié comme cadre courant ; conservation des exigences produit et techniques utiles et des imports Expo/synchronisation. | 30b7a12f329863907bd785eddbd558006ca5763d |
| .github/pull_request_template.md | Remplacement des états, désignations et barrières du protocole par un modèle de livraison BMAD : story/lot, critères d'acceptation, tests, preuves, documentation, revue et état Git. | 78cce3ddedbc04c53bc84f785dd03fee4aed4d7d |
| .github/ISSUE_TEMPLATE/development-slice.md | Modèle de story/lot BMAD ; conservation du périmètre, sources, tests et livrables ; retrait des identifiants Txx-Sxx et de l'attente de verdicts d'orchestration imposés. | 0c13a917d6655b0bb939764c4d762a2913feeb33 |

La modification des deux modèles GitHub est une dépendance directe du nettoyage : ils prescrivaient encore explicitement les anciens états et renvoyaient à AI_ORCHESTRATION.md. Aucun nouveau protocole ni machine à états n'est créé. Les chemins des fichiers existants sont conservés.

## Conservation des acquis

- Section « Livraison documentaire obligatoire de chaque mission » de CLAUDE.md conservée textuellement, conformément à la demande de Hermann de disposer des rapports Markdown sur GitHub.
- docs/AGENTS.md (documentation Expo v57) et .claude/rules/synchronisation-code-documentation.md conservés à l'identique, imports maintenus.
- Exigences produit : sources de vérité, conservation des acquis, priorité aux primitives natives, protection des données, coordination des migrations, validation sur appareil quand nécessaire. Ces règles ne sont pas abandonnées avec les anciens protocoles ; elles sont distinguées du déroulement d'orchestration.
- Fichiers .github/AI_ORCHESTRATION.md et .github/AI_ORCHESTRATION_CONTINUITY.md conservés à l'identique. Leur chargement automatique par CLAUDE.md est retiré. Aucun fichier historique, rapport, workflow GitHub, script d'orchestration, automation, code applicatif, document fonctionnel ou écran Figma modifié. La suppression ou désactivation des anciens mécanismes n'entre pas dans cette intervention.
- Le chantier OpenSpec indépendant et ses archives ne sont pas modifiés.

## Contrôle après modification

Deuxième passe directe par GitHub au commit `0c13a917d6655b0bb939764c4d762a2913feeb33` :

| Contrôle | Résultat |
|---|---|
| Anciens imports dans CLAUDE.md | Absents |
| Section « Diagnostic historique obligatoire de VNext » | Absente |
| Règle de livraison documentaire originale | Identique |
| Imports des règles Expo et synchronisation | Présents |
| Modèles GitHub : états hérités, Txx-Sxx, renvois aux anciens protocoles | Absents |
| Empreintes des règles Expo/synchronisation et des deux anciens fichiers | Identiques à la baseline |
| Noms des fichiers et texte UTF-8 | Contrôlés, aucun caractère dégradé détecté |
| Delta avant ce rapport | Exactement les trois fichiers d'instructions et modèles ci-dessus |

Aucun test applicatif applicable : changements documentaires exclusivement. Pas de validation sur iPhone requise. L'état local des sessions Claude et leurs éventuelles surcharges d'instructions n'est pas vérifiable à distance.

## Livraison et suite

Ce rapport constitue le quatrième fichier du delta. Les changements sont publiés sur la branche dédiée, pas fusionnés dans main. La PR #475 et les branches de développement ne sont pas modifiées. L'intégration de cette branche et l'actualisation des worktrees concernés sont nécessaires pour que les nouvelles instructions soient effectivement chargées ; une session Claude déjà ouverte peut devoir être relancée.

Ne pas prétendre avoir supprimé VNext du dépôt ni avoir désactivé ses workflows : seule la référence active dans les instructions de développement et les modèles génériques a été retirée. Ne pas réintroduire d'anciens protocoles pendant la préparation BMAD du lot 1.
