# Séances replanifiées — décompte et routine d'origine retirée (Hermann, 02/01/2027)

Classe B (évolution validée). Ligne d'intégration `integration/fortime-programmes-20261211`, départ `cea4a4f2a`.

## Décisions (texte de Hermann)

1. « Nombre de séances (frise et liste) : compter la séance replanifiée À LA PLACE de la séance manquée — une seule séance pour le créneau, qu'elle soit à venir ou réalisée (règle D-721 : le nombre de séances prévues du programme ne change pas). Si la séance replanifiée est supprimée, la manquée est de nouveau comptée. »
2. « Routine d'origine retirée du programme (Hermann, 02/01/2027) : les séances exécutées restent (initiales ou replanifiées) ; toutes les séances à venir disparaissent, séances replanifiées non faites comprises. Frise : la ligne de la routine reste s'il y a au moins une séance exécutée, sur la période de ces séances, avec leurs points ; sinon la ligne et tous ses points disparaissent. Plus de ligne à part pour une séance replanifiée. »

## Réponses de Hermann aux points À CLARIFIER (02/01/2027, classe B, D-721)

« 1. « Retirer » : même traitement que « Supprimer / Terminer » — supprimer les séances replanifiées non faites de la routine ; les séances faites (initiales ou replanifiées) restent. Frise : la ligne reste s'il y a au moins une séance faite, sinon elle disparaît avec ses points.
2. Ligne de frise d'une routine retirée, supprimée, terminée ou arrivée à sa fin : elle commence à la date de début de la routine (pas à la première séance faite). Routine retirée : elle s'arrête à la date du retrait. Aucune distinction supplémentaire à faire entre routine retirée et routine arrivée à sa fin pour le début de la ligne. »

## Règles appliquées

- Plan du programme (`programPlanModel.buildProgramPlan`) : la séance manquée d'un créneau remplacé par une séance replanifiée non supprimée est marquée `replaced` — toujours affichée, jamais comptée (décompte de la frise : phase, routine ; liste : séances par semaine et volumes, `planDescription`). La séance replanifiée est comptée à son jour, y compris dans le décompte de sa routine d'origine. Séance replanifiée supprimée (routine ponctuelle supprimée ou séance « Supprimée ») : la manquée recompte.
- Tableau de bord / adhérence : inchangé — `periodItemsOf` comptait déjà la replanifiée à la place du créneau (D-721).
- « Supprimer » / « Terminer » une routine depuis le programme (`ProgramService.deleteRoutine`, `commitEdit.remove` → `PlanningService.deleteRoutine(…, { withReplacements })`) : les routines ponctuelles qui remplacent un de ses créneaux suivent la même règle (non faites : supprimées ; exécutées : conservées). La routine se termine à la date du retrait (date du jour, réponse 2) [terminée à sa dernière séance exécutée (commit 02b51a697) — remplacé le même jour]. Sans aucune séance exécutée : supprimée, avec ses séances replanifiées. Une séance replanifiée exécutée suffit à garder la routine d'origine ; la confirmation est alors « Terminer la routine ? ».
- Frise : plus de ligne à part pour une séance replanifiée ; une routine ponctuelle dont la routine d'origine n'est pas dans le programme est écartée du plan (ni ligne, ni point, ni décompte) [« la routine ponctuelle garde sa ligne » (02/01/2027, commit cea4a4f2a) — remplacé].
- « Retirer » (réponse 1 ; `commitEdit.detach`, `ProgramService.detachRoutine`) : routine avec au moins une séance faite (initiale ou replanifiée) — même traitement que « Terminer » : elle reste dans le programme, terminée à la date du retrait, séances à venir et replanifiées non faites supprimées ; ses séances faites restent affichées et comptées sur la frise. Sans séance faite : la routine quitte le programme (D-549, elle garde ses créneaux hors du programme) ; ses séances replanifiées non faites sont supprimées ; plus de ligne ni de points. [Routine retirée toujours détachée, séances faites comprises — remplacé.] Conséquence : une routine commencée retirée ne continue plus hors du programme.
- Début de la ligne (réponse 2) : date de début de la routine dans tous les cas — inchangé par ce lot (`buildProgramPlan`, `barStart`).
- Journal / Planning (suppression hors programme) : inchangés.

## À CLARIFIER

Aucun (les deux points ont reçu une réponse de Hermann le 02/01/2027, ci-dessus).

## Synchronisation documentaire

Classe B. Registre ch. 07, D-721 : deux puces ajoutées (texte de Hermann), formulations remplacées annotées — patch `registre-replanifiees.patch`, **préparé, non appliqué** (source sur `docs/programmes-paliers-reconciliation-20261210`), `git apply --cached --check` OK sur un index temporaire.
