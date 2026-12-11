# KODJO — Reprise du développement des programmes avec BMAD

11/12/2026 — cadrage rectifié à la demande de Hermann.

## Référentiel de travail

Hermann précise que la méthodologie en usage est **BMAD** et que les anciens protocoles d'orchestration ont été abandonnés. Il ne faut ni convertir ces protocoles, ni les réintroduire, ni superposer leurs barrières au workflow BMAD.

Cette note remplace le cadrage précédent publié au commit `36dda9b448a1cc78852d6ab794b04d26ee055697`. Le rapport précédent reste conservé pour la traçabilité, mais ses prescriptions fondées sur V1.3 ne sont plus applicables à cette mission.

Le plan directeur Programmes, Phases, Repos et Paliers reste approuvé au candidat `ee597b0c3273529a927f18de956357eb73f7328d`, PR #475. [Rapport R4](https://github.com/MyUncried/Application-Routine/blob/a672d282461e898b2aab086d76a74e2ca23a5ab6/.github/orchestration/reports/2026-12-11_PROGRAMME-PALIERS-PLAN-V2-REVUE-R4.md). Conserver ses conclusions fonctionnelles et techniques, non les prescriptions d'orchestration obsolètes.

Sources de vérité : spécifications fonctionnelles et techniques, registre des décisions validées, Figma pour le rendu, code et tests pour l'état implémenté, artefacts BMAD du projet pour le déroulement du développement.

## Objectif : développer, sans nouvelle boucle de planification générale

- Utiliser le workflow BMAD effectivement en place dans KODJO et réutiliser les artefacts déjà disponibles, notamment dans `_bmad-output`. Ne pas inventer une version, une configuration ou des étapes BMAD non vérifiées.
- Ne pas rouvrir le plan directeur, ni les décisions acquises. Transformer son périmètre en travaux BMAD du lot 1, avec critères d'acceptation et tests.
- Laisser Claude résoudre les choix techniques ordinaires dans le cadre des exigences. Regrouper les seuls arbitrages produit indispensables que les sources ne permettent pas de résoudre.
- Réserver la revue de plan aux contradictions significatives, risques de régression ou perte de données, défauts de faisabilité et changements de périmètre. Ne pas multiplier les contre-revues sur les détails d'implémentation qui peuvent être vérifiés dans le code et les tests.
- Appliquer les validations prévues par le workflow BMAD réellement utilisé, sans ajouter de barrière héritée des anciens protocoles. Préserver la qualité, la protection de l'historique, les tests et la traçabilité Git.

## Lot 1 — Prochaine mission

Préparer les artefacts BMAD nécessaires à l'implémentation du lot 1, en réutilisant le plan directeur et les six préalables L1-P1 à L1-P6 du rapport R4 : projection et identité des occurrences décalées, marques manuelles, bornage, date de fin fixe, recalage après changement de début, transactions et lancement concurrent.

Rendre accessibles les décisions D-673 et D-674 dans le référentiel effectif du lot. Préserver la séparation des branches tant qu'une intégration n'est pas explicitement autorisée. Vérifier la baseline réelle et coordonner les migrations concurrentes. Ne pas anticiper les écrans, le bornage ou les paliers des lots ultérieurs.

Les conclusions de R4 relatives à la conception, aux risques et aux tests restent valables. Ne pas transformer les anciens identifiants de tranche, les états formels ou les mécanismes de verrouillage prescrits par V1.3 en préalables supplémentaires. La préparation, l'exécution et les revues suivent BMAD et les instructions actuelles de Hermann.

## Incohérence documentaire constatée

Sur la baseline Git `a8f26feb5e06899daf72fdf7cc95ed5a748353a3`, le fichier [CLAUDE.md](https://github.com/MyUncried/Application-Routine/blob/a8f26feb5e06899daf72fdf7cc95ed5a748353a3/CLAUDE.md) importe encore `.github/AI_ORCHESTRATION.md` et `.github/AI_ORCHESTRATION_CONTINUITY.md`, et contient une section historique VNext. Ces références résiduelles peuvent expliquer la réapparition des anciens protocoles dans les demandes de revue. Leur présence ne signifie pas qu'ils sont encore applicables.

Signaler et identifier les instructions obsolètes pour nettoyage ciblé ultérieur. Ne pas supprimer ni modifier ces fichiers au titre de cette note : aucune intervention de ce type n'a été autorisée ici. Conserver la livraison des rapports Markdown sur GitHub demandée par Hermann, indépendamment de l'ancien protocole.

Limites : configuration BMAD exacte et état local de Claude non vérifiés ; le chemin `_bmad/bmm/config.yaml` n'existe pas sur la baseline consultée, tandis que `_bmad-output` est présent. Claude doit utiliser sa configuration BMAD réelle, sans en déduire une absence de BMAD du dépôt distant.

Aucune modification de code, de Figma, de plan directeur, de configuration BMAD ni des anciens fichiers d'instructions. Aucune fusion. Seule cette note rectificative est publiée.
