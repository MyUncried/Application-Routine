# Séances replanifiées — décompte et routine d'origine retirée (Hermann, 02/01/2027)

Classe B (évolution validée). Ligne d'intégration `integration/fortime-programmes-20261211`, départ `cea4a4f2a`.

## Décisions (texte de Hermann)

1. « Nombre de séances (frise et liste) : compter la séance replanifiée À LA PLACE de la séance manquée — une seule séance pour le créneau, qu'elle soit à venir ou réalisée (règle D-721 : le nombre de séances prévues du programme ne change pas). Si la séance replanifiée est supprimée, la manquée est de nouveau comptée. »
2. « Routine d'origine retirée du programme (Hermann, 02/01/2027) : les séances exécutées restent (initiales ou replanifiées) ; toutes les séances à venir disparaissent, séances replanifiées non faites comprises. Frise : la ligne de la routine reste s'il y a au moins une séance exécutée, sur la période de ces séances, avec leurs points ; sinon la ligne et tous ses points disparaissent. Plus de ligne à part pour une séance replanifiée. »

## Règles appliquées

- Plan du programme (`programPlanModel.buildProgramPlan`) : la séance manquée d'un créneau remplacé par une séance replanifiée non supprimée est marquée `replaced` — toujours affichée, jamais comptée (décompte de la frise : phase, routine ; liste : séances par semaine et volumes, `planDescription`). La séance replanifiée est comptée à son jour, y compris dans le décompte de sa routine d'origine. Séance replanifiée supprimée (routine ponctuelle supprimée ou séance « Supprimée ») : la manquée recompte.
- Tableau de bord / adhérence : inchangé — `periodItemsOf` comptait déjà la replanifiée à la place du créneau (D-721).
- « Supprimer » / « Terminer » une routine depuis le programme (`ProgramService.deleteRoutine`, `commitEdit.remove` → `PlanningService.deleteRoutine(…, { withReplacements })`) : les routines ponctuelles qui remplacent un de ses créneaux suivent la même règle (non faites : supprimées ; exécutées : conservées). La routine se termine à sa dernière séance exécutée, initiale ou replanifiée (« sur la période de ces séances ») [terminée à la date du jour (Hermann, 26/12/2026) — remplacé]. Sans aucune séance exécutée : supprimée, avec ses séances replanifiées. Une séance replanifiée exécutée suffit à garder la routine d'origine ; la confirmation est alors « Terminer la routine ? ».
- Frise : plus de ligne à part pour une séance replanifiée ; une routine ponctuelle dont la routine d'origine n'est pas dans le programme est écartée du plan (ni ligne, ni point, ni décompte) [« la routine ponctuelle garde sa ligne » (02/01/2027, commit cea4a4f2a) — remplacé].
- Journal / Planning (suppression hors programme) : inchangés.

## À CLARIFIER

- « Retirer » (détacher la routine du programme sans la supprimer, D-549) : la routine garde ses séances à venir dans le calendrier et quitte le programme avec son historique ; ses séances replanifiées restent dans le programme mais ne sont plus affichées ni comptées sur la frise. La décision 2 a été appliquée à « Supprimer / Terminer » ; pour « Retirer », faut-il aussi supprimer les replanifiées non faites et garder sur la frise la ligne des séances exécutées ?
- Début de la ligne d'une routine terminée : date de début de la routine (en général le jour de sa première séance), non ramenée à la première séance exécutée — aucune donnée ne distingue une routine retirée d'une routine arrivée à sa fin.

## Synchronisation documentaire

Classe B. Registre ch. 07, D-721 : deux puces ajoutées (texte de Hermann), formulations remplacées annotées — patch `registre-replanifiees.patch`, **préparé, non appliqué** (source sur `docs/programmes-paliers-reconciliation-20261210`), `git apply --cached --check` OK sur un index temporaire.
