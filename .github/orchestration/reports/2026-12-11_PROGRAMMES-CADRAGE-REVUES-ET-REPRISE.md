# KODJO — Cadrage des revues et passage au développement des programmes

Date : 11/12/2026 — ChatGPT, relecteur indépendant.

## 1. Clôture du plan directeur

Le plan directeur a fait l'objet d'une revue initiale et de trois contre-revues. ChatGPT reconnaît avoir contribué à allonger ce cycle en exigeant des précisions relevant parfois du plan détaillé ou de l'implémentation. Hermann demande de mettre fin à ces cycles disproportionnés et de passer au développement.

Le plan directeur est approuvé au candidat `ee597b0c3273529a927f18de956357eb73f7328d`, PR #475, branche plan/programmes-paliers-20261210-v2. Baseline contrôlée : main@a8f26feb5e06899daf72fdf7cc95ed5a748353a3.

Rapport opposable : [R4 — PLAN_APPROVED, plan directeur uniquement](https://github.com/MyUncried/Application-Routine/blob/a672d282461e898b2aab086d76a74e2ca23a5ab6/.github/orchestration/reports/2026-12-11_PROGRAMME-PALIERS-PLAN-V2-REVUE-R4.md).

Ne pas rouvrir les revues F01–F13, R2 et R3, ni les arbitrages acquis. Le directeur ne fait plus l'objet de revue générale, sauf changement substantiel de périmètre, contradiction nouvelle matériellement démontrée ou divergence affectant le contexte autorisé. L'approbation du directeur n'autorise encore aucune implémentation.

## 2. Cadrage opérationnel, sans modification de V1.3

Référence : [AI_ORCHESTRATION.md](https://github.com/MyUncried/Application-Routine/blob/ee597b0c3273529a927f18de956357eb73f7328d/.github/AI_ORCHESTRATION.md), lignes 17–21 (delta, lectures ciblées, performance, absence de seuil artificiel de tours), 38–39 (ambiguïtés nécessaires, pas d'anticipation), 58–73 (stagnation, barrières et autorisation d'écriture).

Ce rapport formalise une proposition d'application proportionnée des dispositions existantes ; il ne remplace ni ne modifie le protocole et ne crée aucune décision produit.

| Étape | Contrôle attendu |
|---|---|
| Plan directeur | Périmètres, dépendances, trajectoire, décisions structurantes et risques majeurs. Clos pour ce chantier. |
| Plan détaillé du lot | Conformité aux décisions applicables, faisabilité, protection des données, interfaces, critères de recette et contexte d'autorisation. |
| Contre-revue éventuelle | Uniquement les écarts bloquants identifiés et leur delta direct. Ne pas étendre à nouveau la revue générale. |
| Implémentation | Claude résout de façon autonome les choix techniques compatibles avec le plan approuvé ; pas de décision produit implicite. |
| Revue d'implémentation | Contrôle indépendant du diff, des tests, de la non-régression et des preuves. |
| Validation humaine | Seulement les arbitrages nécessaires et les contrôles UX/physiques qui exigent Hermann. |

### Seuil de blocage d'une revue de plan

Un refus d'approbation doit être justifié par un écart concret, significatif et sourcé : contradiction fonctionnelle, ambiguïté nécessaire au lot, risque de perte de données ou de régression, défaut de faisabilité, violation des limites du lot ou d'une barrière V1.3.

Ne pas bloquer pour une préférence technique, une rédaction perfectible, un scénario marginal sans impact significatif, un détail relevant d'une tranche ultérieure ou une amélioration facultative. Les choix techniques ordinaires sont laissés à Claude à l'intérieur du périmètre autorisé. Les contrôles pouvant être effectués sur l'implémentation doivent être tracés comme critères de recette plutôt que transformés en cycles supplémentaires de planification.

Chaque constat indique sa source, son impact, le résultat attendu et le moment approprié de contrôle. Les réserves non bloquantes sont distinguées des véritables préalables. Aucun nombre fixe de tours ne vaut approbation automatique. En cas de stagnation, appliquer V1.3 selon sa cause réelle ; ne pas relancer mécaniquement une revue complète.

## 3. Mission immédiate : lot 1

Préparer un plan détaillé concis du lot 1 (modèle, calendrier versionné, phases, repos et occurrences, date de fin fixe, transactions). Réutiliser le directeur approuvé et le rapport R4 ; ne pas refaire leur conception.

Les six préalables L1-P1 à L1-P6 de R4 restent applicables : identité et projection des occurrences décalées, marques manuelles, bornage des créneaux décalés, échéance fixe D-673, recalage Q3-1, transaction et lancement concurrent. Ils doivent être traités au niveau nécessaire pour autoriser le lot, avec critères de vérification, sans imposer prématurément tous les détails de code. Les conflits métier réellement indéterminés sont isolés et soumis ensemble à Hermann. Ne pas reporter une décision indispensable à la phase d'implémentation.

Rendre accessibles D-673 et D-674 dans le référentiel effectif de la branche du lot selon le mode d'intégration documentaire autorisé par Hermann. Ne pas fusionner spontanément les branches. Préserver les frontières des lots et les gates P5-A/P5-B du lot 5. Ne pas anticiper le bornage du lot 2, l'écran du lot 3, les paliers ou la planification par palier.

Préparer la véritable Issue/tranche Txx-Sxx, la baseline Git vérifiée, le mode LOCAL proposé, l'écrivain Claude Code unique, le worktree dédié et le contrôle T4 des migrations. Ne pas inventer d'identifiant ni réserver un numéro de migration sans vérification.

Livrer le plan, son HEAD et les preuves ciblées, puis s'arrêter à PLAN_READY_FOR_REVIEW. ChatGPT effectuera une revue proportionnée du seul lot 1 et, si aucun écart bloquant ne subsiste et que le contexte est vérifié, publiera le PLAN_APPROVED spécifique désignant la tranche, la base, le mode et l'écrivain. Claude pourra alors développer sans nouvelle revue de plan pour chaque choix technique ordinaire, dans les limites approuvées.

## 4. Barrières maintenues

Aucune modification de code avant autorisation explicite du lot. Aucun changement de périmètre ou de règle métier implicite, aucune migration non coordonnée, aucune suppression de protection historique ni de non-régression. Toute divergence qui invalide l'autorisation relève de V1.3. Les preuves d'implémentation et la recette restent requises.

Le présent rapport est une note de cadrage distincte ; il ne modifie ni le plan, ni les spécifications, ni le protocole, ni Figma. Il ne prescrit aucune fusion. Le verdict R4 du directeur reste inchangé.
