# Séances replanifiées — décompte et routine d'origine retirée (Hermann, 02/01/2027)

Classe B (évolution validée). Ligne d'intégration `integration/fortime-programmes-20261211`, départ `cea4a4f2a`.

## Décisions (texte de Hermann)

1. « Nombre de séances (frise et liste) : compter la séance replanifiée À LA PLACE de la séance manquée — une seule séance pour le créneau, qu'elle soit à venir ou réalisée (règle D-721 : le nombre de séances prévues du programme ne change pas). Si la séance replanifiée est supprimée, la manquée est de nouveau comptée. »
2. « Routine d'origine retirée du programme (Hermann, 02/01/2027) : les séances exécutées restent (initiales ou replanifiées) ; toutes les séances à venir disparaissent, séances replanifiées non faites comprises. Frise : la ligne de la routine reste s'il y a au moins une séance exécutée, sur la période de ces séances, avec leurs points ; sinon la ligne et tous ses points disparaissent. Plus de ligne à part pour une séance replanifiée. »

## Réponses de Hermann aux points À CLARIFIER (02/01/2027, classe B, D-721)

« 1. « Retirer » : même traitement que « Supprimer / Terminer » — supprimer les séances replanifiées non faites de la routine ; les séances faites (initiales ou replanifiées) restent. Frise : la ligne reste s'il y a au moins une séance faite, sinon elle disparaît avec ses points.
2. Ligne de frise d'une routine retirée, supprimée, terminée ou arrivée à sa fin : elle commence à la date de début de la routine (pas à la première séance faite). Routine retirée : elle s'arrête à la date du retrait. Aucune distinction supplémentaire à faire entre routine retirée et routine arrivée à sa fin pour le début de la ligne. »

## Suppression de « Retirer » (Hermann, 02/01/2027, remplace D-549)

« Routine d'un programme — suppression de « Retirer » (Hermann, 02/01/2027, remplace D-549 « retire sans supprimer »). Classe B.
Une routine de programme a des dates bornées au programme : elle n'a pas de sens hors de lui.
1. Balayage d'une routine dans « Modifier le programme » : une seule action.
   - Routine jamais commencée → bouton « Supprimer » ; fenêtre « Supprimer la routine <nom> ? », message « Ses créneaux à venir sont supprimés. », Annuler · Supprimer.
   - Routine commencée (au moins une séance faite, séance replanifiée faite comprise) → bouton « Terminer » (même libellé que la fenêtre) ; fenêtre « Terminer la routine ? », message « Ses séances réalisées restent dans le programme. », Annuler · Terminer.
2. Effet : arrêt à la date du jour ; séances à venir supprimées, séances replanifiées non faites comprises ; séances faites conservées. Frise : ligne de la date de début de la routine à la date de l'arrêt s'il y a au moins une séance faite, sinon plus de ligne.
3. Supprimer l'action « Retirer » (bouton, accessibilité, chemin de détachement dans ProgramService) et la logique de scission envisagée. « Rattacher une routine existante » est inchangé.
Recette iPhone : routine jamais commencée → Supprimer ; routine commencée → Terminer, ses séances faites restent sur la frise.
Pas de test de migration, pas de contrôle du rendu. »

[La réponse 1 ci-dessus (« Retirer » : même traitement que « Supprimer / Terminer ») est remplacée par cette décision.]

## « Aucun » dans Planifier (Hermann, 02/01/2027)

« Non : choisir « Aucun » dans Planifier est un geste différent — l'utilisateur sort la routine du programme pour la garder, et règle ses dates dans le même écran. Pas de suppression ni d'arrêt. Précisions (Hermann, 02/01/2027, classe B) :
1. Routine déjà commencée : ses séances faites restent comptées dans le programme. La routine y est terminée à la date du jour et continue hors programme à partir de ce jour (scission ; moyen technique à ton choix, à signaler dans le compte rendu).
2. Séances replanifiées non faites de la routine : supprimées.
3. Échéances liées au programme (Début à une échéance, Fin du programme) : converties en dates fixes à la bascule sur « Aucun », lignes déverrouillées et modifiables avant enregistrement. »

Mise en œuvre (`ProgramService.leaveProgram`, appelé par Planifier après l'enregistrement de la routine) :
- séances replanifiées non faites supprimées (`PlanningService.deleteUnstartedReplacements`) ;
- routine jamais commencée (ni séance faite, ni séance replanifiée faite) : elle sort du programme, sans suppression ni arrêt (`detachRoutine`, inchangé) ;
- routine commencée — **scission** (choix technique, classe D) : la routine d'origine garde son identifiant, ses séances faites et ses passages de paliers ; elle reste dans le programme, terminée à la date du jour (même règle que « Terminer ») — sa ligne de frise va de son début à aujourd'hui. Une **nouvelle routine sans programme** (`splitOutsideProgram`) reprend ses réglages enregistrés (séances, heure, répétition, fin, rappel) à partir de la date de début réglée dans l'écran (au plus tôt aujourd'hui), ainsi que ses paliers et son palier en cours (`RoutineLevelService.copyLevels`). Créneaux à venir supprimés gardés supprimés ; créneau déjà fait aujourd'hui exclu de la suite (pas de doublon) ; occurrences modifiées une à une non reprises ; routine sans répétition : pas de suite ;
- à la bascule sur « Aucun » : échéances effacées, les dates réelles actuelles restent (existant, D-698 « dates restent ») ; routine commencée : la date de début devient modifiable (au plus tôt aujourd'hui, valeur initiale aujourd'hui) — c'est le début de la suite. Rien n'est écrit avant « Enregistrer » ; la croix n'enregistre rien.

Réponses de Hermann du même jour (classe B) :
- « Si tu avais modifié une séance à venir pour un seul jour (heure ou contenu), faut-il que la routine hors programme reprenne cette modification ? » → « oui »
- « Pour une routine qui n'a pas de répétition, ses séances à venir sont perdues, car aucune routine n'est créée hors programme pour les reprendre. Faut-il les garder dans la routine hors programme ? » → « une routine sans répétition n'a pas de séances à venir, ou tout au plus l'unique séance planifiée. Donc elle reste hors programme. »

Mise en œuvre : les séances à venir (non commencées, à partir du début de la suite) modifiées une à une passent à la suite (rang recalculé, entrées renvoyées vers celles de la suite) ; l'origine terminée ne garde que ses séances commencées — ni doublon ni orpheline. [Occurrences modifiées une à une non reprises — remplacé.] Routine sans répétition : jamais scindée — séance à venir : elle sort du programme avec elle (comme une routine jamais commencée) ; séance faite : **interprétation** — rien n'est à venir, aucune suite n'est créée, la routine reste dans le programme et sa séance faite y reste comptée (point 1). [Routine sans répétition : pas de suite, quel que soit son état — précisé.]

Documentation : complément de D-698 (texte de Hermann) et annotation de la règle « Routine détachée … garde ses paliers » (D-699) — patch `registre-aucun-planifier.patch`, **préparé, non appliqué** ; `git apply --cached --check` OK sur un index temporaire depuis `origin/docs/programmes-paliers-reconciliation-20261210` (contrôler depuis le blob commité : la copie de travail passe en CRLF). Contrats d'écran (ch. 13) et DSF : aucune formulation contraire trouvée (recherche ciblée « Aucun », « détach », « retire du programme »).

## Règles appliquées

- Plan du programme (`programPlanModel.buildProgramPlan`) : la séance manquée d'un créneau remplacé par une séance replanifiée non supprimée est marquée `replaced` — toujours affichée, jamais comptée (décompte de la frise : phase, routine ; liste : séances par semaine et volumes, `planDescription`). La séance replanifiée est comptée à son jour, y compris dans le décompte de sa routine d'origine. Séance replanifiée supprimée (routine ponctuelle supprimée ou séance « Supprimée ») : la manquée recompte.
- Tableau de bord / adhérence : inchangé — `periodItemsOf` comptait déjà la replanifiée à la place du créneau (D-721).
- « Supprimer » / « Terminer » une routine depuis le programme (`ProgramService.deleteRoutine`, `commitEdit.remove` → `PlanningService.deleteRoutine(…, { withReplacements })`) : les routines ponctuelles qui remplacent un de ses créneaux suivent la même règle (non faites : supprimées ; exécutées : conservées). La routine se termine à la date du retrait (date du jour, réponse 2) [terminée à sa dernière séance exécutée (commit 02b51a697) — remplacé le même jour]. Sans aucune séance exécutée : supprimée, avec ses séances replanifiées. Une séance replanifiée exécutée suffit à garder la routine d'origine ; la confirmation est alors « Terminer la routine ? ».
- Frise : plus de ligne à part pour une séance replanifiée ; une routine ponctuelle dont la routine d'origine n'est pas dans le programme est écartée du plan (ni ligne, ni point, ni décompte) [« la routine ponctuelle garde sa ligne » (02/01/2027, commit cea4a4f2a) — remplacé].
- [« Retirer » traité comme « Terminer » ou détaché (réponse 1, commit d330270b7) — remplacé le 02/01/2027 : « Retirer » supprimé.] Balayage de la carte de la routine : une seule action, « Supprimer » (jamais commencée) ou « Terminer » (commencée, séance replanifiée faite comprise), avec les fenêtres de Hermann ; enregistrement par « Enregistrer » (`commitEdit.remove`). Champ `detach` de `ProgramEdit` et son chemin de détachement retirés. « Rattacher une routine existante » inchangé.
- `ProgramService.detachRoutine` reste pour Planifier seulement (programme de la routine changé pour « Aucun », `PlanningScreen`) : comportement d'origine, non cité par la décision.
- Début de la ligne (réponse 2) : date de début de la routine dans tous les cas — inchangé par ce lot (`buildProgramPlan`, `barStart`).
- Journal / Planning (suppression hors programme) : inchangés.

## À CLARIFIER

Aucun (les deux points ont reçu une réponse de Hermann le 02/01/2027, ci-dessus).

## Synchronisation documentaire

Classe B. Registre ch. 07 (D-721, D-549) et contrats d'écran (ch. 13) : déjà mis à jour sur `docs/programmes-paliers-reconciliation-20261210` par l'autre session (commits 44d22f7fb et 153b92d67, D-549 marqué remplacé) — le patch `registre-replanifiees.patch` préparé ici est devenu sans objet (il ne s'applique plus) et a été retiré. Reste `programme-catalogue-retirer.patch` (spécification « Programme — catalogue, création, configuration », ligne « glisser une routine vers la gauche la retire du programme sans la supprimer » annotée remplacée) : **préparé, non appliqué**, `git apply --cached --check` OK sur un index temporaire.
