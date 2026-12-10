# [ChatGPT] PLAN_CHANGES_REQUESTED — contre-revue R2 du plan Programmes / Paliers, PR #475

Date : 10/12/2026. Protocole KODJO V1.3. Revue indépendante documentaire et technique du plan, non revue d'implémentation.

**Verdict : PLAN_CHANGES_REQUESTED.** Le plan révisé est substantiellement amélioré ; le découpage et la plupart des corrections sont acceptés au niveau du plan directeur. Les réserves résiduelles sont ciblées. Les points R2-01 à R2-03 doivent être fermés avant l'autorisation du lot 1 ; R2-04 et R2-05 doivent être explicitement inscrits comme préalables bloquants du plan détaillé du lot 5, sans développer ce lot maintenant. R2-06 est une correction de traçabilité documentaire. Aucun lot autorisé en implémentation ; aucun nouvel arbitrage sur les décisions déjà rendues.

## 1. Référentiel et attestations

- Dépôt : MyUncried/Application-Routine.
- PR [#475](https://github.com/MyUncried/Application-Routine/pull/475) : ouverte, non fusionnée, PLAN_READY_FOR_REVIEW dans le plan.
- Branche : plan/programmes-paliers-20261210-v2.
- Candidate SHA examiné : 547ef77090cbbacb0bff855f1d6634090109d5b7.
- Baseline : main@a8f26feb5e06899daf72fdf7cc95ed5a748353a3, confirmée inchangée directement par GitHub au contrôle et avant publication.
- Candidat précédent : f25fbec68478245c67b9442f4951906bd36d1ba0.
- [Delta vérifié](https://github.com/MyUncried/Application-Routine/compare/f25fbec68478245c67b9442f4951906bd36d1ba0...547ef77090cbbacb0bff855f1d6634090109d5b7) : 3 commits d'avance, 0 de retard ; 6 fichiers modifiés (plan et cinq documents normatifs), aucun fichier applicatif.
- Plan : [.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2.md](https://github.com/MyUncried/Application-Routine/blob/547ef77090cbbacb0bff855f1d6634090109d5b7/.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2.md), 442 lignes environ, selon comptage des lignes vides.
- [Revue précédente F01–F13](https://github.com/MyUncried/Application-Routine/blob/bb47054ff717b4f56d1c7d6c8da7a1f8b288e581/.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2-REVUE-INDEPENDANTE.md), relue depuis son commit immuable.
- Protocole [.github/AI_ORCHESTRATION.md](https://github.com/MyUncried/Application-Routine/blob/547ef77090cbbacb0bff855f1d6634090109d5b7/.github/AI_ORCHESTRATION.md), notamment l.38–39, 67–73 : aucune règle inventée, aucune anticipation de tranche ; approbation par lot avec contexte Git, mode et écrivain.
- Documents relus à ce HEAD : registre 07 (D-630, D-669, D-670, D-671, D-672 et règles liées), calendrier, bornage, réconciliation des paliers, chapitre 13 CE-PROG-02-C et CE-PROG-04 ; contrôle ciblé des dépendants (ch. 10, 09, 12, DSF Programme, PRODUCT). Comparaison directe des cinq documents modifiés avec le candidat précédent.
- Code relu à la baseline : occurrences.ts (dont l.32–35, 99–118, 160–254), ProgramService.ts (131–248), ExecutionService.ts (prepare/start), ExecutionScreen.tsx (prepare, start, chaîne), PlanningService.ts (autoAttachment l.813–839), ReminderScheduler.ts (24–43, 87–103, 132–140), ReminderOpenGate.tsx (14–30), constants.ts ; répertoires de migrations des branches nommées dans T4.
- Le contrôle Figma de la première revue reste référencé : cette révision ne demande aucune modification de maquette. Pas de nouvelle vérification graphique exhaustive dans R2 ; le rendu A-E2 reste en cours de conception par Hermann. Les arbitrages AR-1/2/3 sont fonctionnels, et la conformité visuelle/interaction sera vérifiée aux lots concernés.
- Les numéros de ligne qui suivent désignent le plan révisé et les sources à ce SHA, ou le code à la baseline. Aucun test applicatif exécuté : il n'y a pas de nouvelle implémentation à tester.

### Décisions acquises, à ne pas rouvrir

A-E1, A-E2, A-E3, A-P1 à A-P3, D-635, D-668, D-669, D-670, D-671, D-672. AR-1 : repos ponctuel reporté ; AR-2 : une séance déplacée à la main peut être posée sur un jour de repos et reste rendue, rappelée et comptée, y compris si le repos est créé après le déplacement ; AR-3 : même règle pour le créneau ajouté à la main. Le rang de rotation ne change pas par suppression d'un jour de repos de la projection. Aucune nouvelle demande de redesign, aucun nouveau mécanisme de planification de routine, aucune segmentation. A-E2 est intégré au domaine dès le lot 1 ; seule la partie visuelle correspondante du lot 3 attend le rendu exact.

## 2. Contre-vérification F01 à F13

| Constat | Preuve relue | Verdict au niveau du plan directeur |
|---|---|---|
| F01 Calendrier historique | T1 l.76–83, migration l.260, tests l.313 | PARTIELLEMENT CONFORME. Version datée, invariant de préfixe et tests corrects ; reste à préciser le calcul de la fin et des transitions sur un calendrier composé de plusieurs versions, et l'ancrage historique. R2-01. |
| F02 Repos et occurrences | T2 l.85–98, tests l.314 ; occurrences.ts l.32–35, l.160–254 | PARTIELLEMENT CONFORME. Filtre unique à la date effective, rotation, exceptions AR-2/3 et commencées pris en compte ; contradiction sur rappels et compteurs, propagation normative incomplète. R2-02. |
| F03 Migrations | T4 l.114–131, l.270/315 ; empreintes Git ci-dessous | CONFORME pour le mécanisme de coordination. Inventaire de la chaîne confirmé sur les branches accessibles citées ; référence Distance inaccessible et inventaire global non certifié. Refaire le contrôle imposé avant codage/fusion. |
| F04 Atomicité | T3 l.100–112, tests l.316 ; ProgramService.ts l.150–165, 202–214, 243–248 | PARTIELLEMENT CONFORME. Transaction, brouillon, confirmations, rappels post-commit et interface des lots bien définis ; reste à sécuriser la revalidation dans le même contexte atomique et distinguer compensation de l'annulation sans écriture. R2-03. |
| F05 Préparation avant instantané | Lot 5 l.224–235 ; code ExecutionScreen et PlanningService | PARTIELLEMENT CONFORME. Huit chemins principaux et lien porté par la séance préparée ; rattachement automatique hors Agenda omis, choix temporel du palier au rattrapage non démontré. R2-04, préalable du lot 5. |
| F06 Franchissement paresseux | Lot 5 l.217–223, test l.318 | CONFORME sur l'approche pure, chronologique et idempotente ; compléter les critères de fermeture pour les échéances multiples pendant repos, changements de règle et consolidation historique. R2-05, préalable du lot 5. |
| F07 Données/matrice | Lot 5 l.203–216, migration l.264, C17/A-P3 l.304/312 | CONFORME au niveau du plan directeur. Les besoins et opérations demandés sont tracés. Le schéma, les instantanés et les tests détaillés restent à valider avant ce lot. |
| F08 Distance/GPS | Lot 5 l.237, risques l.330 | CONFORME au niveau du plan directeur. Vérification du référentiel éligible sur la future baseline, pas d'anticipation de Distance ni du lot 6. |
| F09 Collisions | Lot 2b l.171–177, migration l.262, test l.298 | CONFORME. Acceptation par paire d'occurrences, réévaluation en cas de changement, pas de fusion/suppression automatique. Détail au plan du lot 2b. |
| F10 Matrice de couverture | l.272–322 | PARTIELLEMENT CONFORME. Matrice effective E/M/P/B/C/A-E/A-P/D-672 et niveaux ; C18 réservé au lot 6 ; compléter uniquement les tests résiduels R2-01 à R2-05. |
| F11 Échéance ferme / Enregistrer | l.183–184, l.258, l.378–383 ; registre D-669 A01/D-671, CE-PROG-02-C, bornage §1, réconciliation §2.7 bis | CONFORME sur les arbitrages et données, annotation résiduelle à corriger (R2-06). Rendu A-E2 ne bloque que la partie correspondante du lot 3. |
| F12 Lots et gates | l.60, l.133–147, l.244–250, l.409 | CONFORME. PR distinctes, dépendances, comportement intermédiaire, repos ponctuel reporté AR-1, lot 6 non anticipé. Approbation du plan directeur distincte d'une autorisation d'implémenter. |
| F13 PRESERVE/CHANGE/FORBIDDEN | l.335–370 ; protections explicites | CONFORME au niveau du plan directeur, sous réserve d'aligner les descriptions de R2-02/R2-04 sur ces protections. REWORK06 maintenu ; faisabilité de la roue au plan du lot 3, aucun repli maison autorisé. |

F07 à F09, F12 et F13 ne sont pas à retravailler de manière générale. Aucun des compléments ci-dessous ne justifie de réécrire le plan complet.

## 3. Corrections résiduelles avant autorisation du lot 1

### R2-01 — F01 : calendrier versionné, durée prescrite et ancrage

**Bloquant pour le lot 1.**

**Sources :** plan T1 l.78–83, l.154, migration l.259–260, test F01 l.313 ; Calendrier §1 l.15–20, §2 l.24–30, §3 l.45–49, §5/P8 l.69–70 ; D-633, D-670 ; D-635 pour les mutations des bornes du programme.

La version datée et l'invariant de préfixe sont une bonne correction. Il reste à garantir que la suite du calendrier utilise réellement le passé figé pour **calculer les durées restant à accomplir**, et pas seulement pour réafficher le passé.

Cas déterministe, calcul arithmétique (exemple de recette, pas un test exécuté) :

- Programme prescrit de 10 jours actifs, sans repos au départ.
- Les jours J1 à J5 ont été actifs. On configure à J5 un repos inséré de 2 jours tous les 5 jours ; P8 impose un effet à J6.
- Les anciens jours J4/J5 ne deviennent pas du repos. L'ancrage de la cadence reste S : J9/J10 constituent le premier repos applicable après l'effet.
- Résultat : J1–J8 actifs, J9–J10 repos, J11–J12 actifs. Fin J12, soit exactement 10 jours actifs. Recalculer indépendamment une nouvelle version depuis S comme si elle avait toujours été applicable conduirait à une fin J16, puis à 12 jours actifs dans le calendrier composite ; le préfixe pourrait être correctement restitué, mais la fin serait fausse.

Le même contrôle est nécessaire pour le nombre de jours consommés dans la phase active et ses transitions. Le schéma l.260 liste les versions de réglages et leurs phases mais ne cite pas explicitement S ni la base calendaire historique ; relire depuis le seul début courant du programme est insuffisant si une borne a changé.

**Correction :** expliciter l'invariant complémentaire : projection future calculée à partir des états effectifs préservés (jours consommés, phase et transitions), repos à cadence ancrée selon la règle, durée totale prescrite respectée en mode inséré. Conserver l'ancrage et les limites nécessaires pour chaque version ou un équivalent garantissant le résultat. Appliquer le bornage et les règles de liaison D-635, sans introduire un versionnement général de toutes les modifications ordinaires des routines. Le choix technique concret appartient au plan du lot 1.

T1 l.79 généralise en outre « demain » aux modifications de phases alors que P8 vise explicitement le repos ; M3 est acté « à l'enregistrement » et M7/P7 a sa date propre. Préciser qu'une version ne modifie pas les effets métier des mutations M1–M8 : distinguer instant de validation, date d'effet observable et jours historiques protégés. Ne pas décider d'une nouvelle règle générale en assimilant toutes les opérations à P8.

**Fermeture :** ajouter le scénario J1–J12 (et son inverse, suppression/modification de repos), un scénario de phase active et modification de début/fin autorisée, avec assertion de préfixe ET de durée/transition future. Les dates effectives, pas uniquement l'historique d'exécution, doivent être cohérentes. Aucun arbitrage produit nouveau n'est requis pour garantir ces invariants.

### R2-02 — F02/F10 : exceptions AR-2 et AR-3 non propagées de manière cohérente

**Bloquant pour le lot 1.**

**Sources :** plan T2 l.92–98, l.194, tests l.307/314 ; registre D-630 l.3557/3559, D-669 A04 l.3675 et D-672 § Comptage ; Calendrier l.18–19, l.78–80 ; ch10 l.2846 et 2852 ; CE-PROG-02-C § Comptage l.6523 environ.

Le plan applique correctement les exceptions sur date effective et affirme que les occurrences déplacées/ajoutées sont rendues, rappelées et comptées (l.93 et 96). Pourtant l.98 conclut : « aucun rappel un jour de repos ». C'est incompatible avec AR-2/AR-3. La source antérieure est conservée au registre l.3557 avec un ajout daté, mais l.3559 réitère l'interdiction générale. La définition du Calendrier l.18 est corrigée ; son §6 l.80 dit encore « aucun créneau pendant un repos ». D-669 A04 « Les compteurs de séances ne progressent pas pendant un repos » n'est pas annoté. D-672 dit « Un repos ne porte aucune séance, donc aucune marque » et « Une semaine entièrement en repos n'affiche rien ». Le ch10 l.2852 exclut les séances « hors repos », et CE-PROG-02-C dit « repos sans marque ». Ces contradictions concernent directement les lots 1, 4 et 5.

**Correction sans rouvrir AR :**

- Corriger T2 l.98 : aucun rappel lié à une occurrence ordinaire filtrée ; les occurrences manuellement déplacées/ajoutées et conservées restent éligibles aux règles existantes de rappel (réglage, permission, date). Ne pas produire de rappels inconditionnels si le rappel est désactivé.
- Annoter explicitement comme remplacées/complétées par AR-2/AR-3 les interdictions générales dans D-630, D-672, ch10 et CE-PROG-02-C ; conserver les textes d'origine. Une séance exceptionnelle rendue est comptée dans les volumes de la vue du plan selon D-672, sans traiter la période comme une phase d'exécution supplémentaire. Le jour garde sa nature de repos au sens du calendrier (§1).
- Pour les paliers, concilier AR (« comptée comme une autre ») et A04. Si l'exception compte comme créneau complété au sens A09/A-P1, le dire explicitement et annoter la restriction antérieure ; ne pas supposer que la règle de temps des paliers ou les conditions de transition changent. Si la portée précise de « comptée » pour le compteur de franchissement n'est pas déterminable, l'isoler comme unique question avant le lot 5 ; ne pas rouvrir les droits d'exécution, rappel et restitution déjà tranchés, ni bloquer le lot 1 pour cette seule question de progression.
- Compléter la priorité des cas dans le filtre : commencé/protégé ; déplacement ou ajout manuel admissible ; occurrence ordinaire ; trace de suppression, avec les règles historiques. Le champ `manual.dateTime` existant regroupe date OU heure (occurrences.ts l.188), et les groupes séances/rappel sont séparés ; ne pas déduire qu'une quelconque exception manuelle rend automatiquement une occurrence admissible sur un repos. S'appuyer sur les données qui attestent le déplacement ou l'ajout, préserver D-536. Ne pas masquer les traces passées protégées par une modification future.
- Rang : **confirmé** par occurrences.ts l.32–35 et l.232–239, qui incrémente avant retrait/exclusion. AR-3 est un créneau ajouté ; l.147–153 et l.247–251 montrent qu'il est hors répétition/rotation produite. T2 ne doit pas introduire de nouveau rang de rotation pour ces exceptions.

**Fermeture :** corriger le texte et les attendus des tests F02/C20, notamment rappel actif vs désactivé, repos créé après déplacement/ajout, jour/semaine entièrement en repos avec une exception, marque et comptage prévu/réalisé, parcours d'exception et trace historique. Ajouter le test de progression correspondant avant lot 5 (A-P1 pour les créneaux à plusieurs séances). Le filtre reste unique ; ne pas ajouter un second filtre global de repos dans ReminderScheduler ou Plan.

### R2-03 — F04 : revalidation atomique et annulation compensatoire

**Bloquant pour le lot 1, précision technique ciblée.**

**Sources :** plan T3 l.102–112, test F04 l.316, PRESERVE l.347 ; D-536 et D-669 A07 ; ProgramService.ts l.131–165, 202–214, 239–248.

T3 est nettement amélioré : une transaction SQLite pour les écritures concernées, rappels hors transaction, projection et confirmations en amont, rollback. Cependant, les étapes 4 et 5 décrivent une revalidation par relecture puis une transaction. Il faut garantir qu'une occurrence ne commence pas entre la dernière vérification de protection et l'écriture (course de type check-then-write). Une relecture avant la transaction, à elle seule, ne fournit pas cette garantie.

**Correction :** placer le contrôle décisif de cohérence/protection dans le même contexte atomique que l'écriture, ou décrire un mécanisme équivalent qui empêche cette course. En cas de divergence, annuler la transaction et refaire la projection/confirmation hors transaction, sans bloquer une transaction pendant un dialogue utilisateur.

Ne pas reconcevoir le mécanisme validé `discardModalWork`. T3 l.110 distingue déjà correctement le cas des objets créés provisoirement dans la feuille : leur annulation compensatoire implique des écritures existantes (ProgramService.ts l.243–248, y compris createdProgramId). La matrice F04 « annulation sans écriture » doit donc distinguer un brouillon ordinaire d'une création provisoire suivie de compensation. Vérifier qu'aucune donnée indésirable ni rappel orphelin ne subsiste et que la protection de l'historique est respectée.

**Fermeture :** test de concurrence au moment de la validation, test du rollback et test explicite du chemin « + Planifier une séance » puis Annuler avec programme provisoire. Ne pas transformer le mécanisme de rappels hors transaction en transaction SQLite fictive. Conserver l'interface lot 1 → lot 2 et les limites du lot 1.

## 4. Préalables explicites au lot 5, sans anticipation du développement

### R2-04 — F05 : préparation et rattachement automatique hors Agenda

**Bloquant pour le plan détaillé du lot 5, non pour la seule réalisation du lot 1 après clôture de R2-01–03.**

**Sources :** plan l.224–235, PRESERVE l.343–346 ; D-553, RM-054b, D-536 ; réconciliation D-671 §2.3 l.54–59, §2.4 l.61–65. Code à a8f26feb :

- `src/features/execution/ExecutionScreen.tsx` l.242 : prepare avant démarrage ; l.480–490 : si absence d'origine et de chaîne, appel `planning.autoAttachment` au moment de start.
- `src/features/planning/PlanningService.ts` l.813–839 : choix d'un créneau autonome éligible de la même séance le jour du lancement, classement par proximité horaire puis ancienneté, sinon null. Un parcours n'est pas éligible à cette auto-association.
- `src/features/planning/ReminderOpenGate.tsx` l.14–30 : ouvre la première séance du rappel avec `sessionId` uniquement ; aucun lien d'occurrence dans les paramètres de route.
- `src/features/execution/ExecutionService.ts` l.213–227 : préparation sans persistance, snapshot avant start.

La ligne « Séance libre depuis le catalogue (sans lien) → Référence seule, inchangé » n'est correcte que lorsque l'auto-rattachement ne trouve **réellement aucune occurrence éligible**. Sans cette distinction, une séance rattachée automatiquement peut être exécutée sans le palier applicable, ou le lien porté par la séance préparée empêcherait un rattachement D-553 qui existe aujourd'hui. Le toucher de notification emprunte également un chemin sans origine explicite. Ce constat est directement démontré par le code, et non une demande de nouveau parcours.

**Correction :** inscrire le raccordement de D-553/RM-054b dans les préconditions de F05. Résoudre le contexte effectif avant figement, conserver les règles existantes d'auto-rattachement et contrôler sa validité au départ. Distinguer une séance réellement hors planification, une séance auto-rattachée, un rappel et un parcours non éligible à l'auto-rattachement. Ne pas inventer une nouvelle règle de sélection de routine lors d'un rappel. Si les conditions changent entre aperçu et start, revalider/repréparer avec les règles applicables plutôt que lancer un snapshot incohérent.

Autre point : le plan l.224/230 choisit systématiquement le palier de la date effective de l'occurrence rattrapée ; D-671 §2.3 parle du palier actif au lancement, et D-536 autorise des modifications sur des occurrences passées non commencées. La date de rattachement au calendrier et la date de résolution de la prescription ne sont pas nécessairement la même règle. Ne pas convertir silencieusement le rattrapage en exécution d'un ancien palier si la source ne le prescrit pas. Vérifier la règle normative exacte et l'inscrire au plan du lot 5, ou isoler la question si elle est réellement indéterminée. Une occurrence déjà commencée garde sa prescription ; pour un parcours commencé avec séances restantes, ne pas déduire la prescription de toutes les séances du seul snapshot de la première. Le plan du lot 5 doit préciser comment est conservé le contexte applicable aux séances restantes sans figer à nouveau une prescription protégée.

**Critères complémentaires :** catalogue sans occurrence, catalogue avec auto-rattachement à une routine avec palier, concurrence de plusieurs créneaux, rappel autonome et rappel de parcours selon l'existant, changement entre aperçu et lancement, rattrapage avant/après transition, parcours commencé avant un changement de palier puis suite, reprise d'un snapshot enregistré. Préserver la séance de référence et le moteur générique. Aucun changement de code d'exécution au lot 1.

### R2-05 — F06/F10 : compléter les garanties temporelles du passage

**Préalable du plan détaillé du lot 5, non un nouveau choix d'architecture.**

**Sources :** plan l.217–223 et l.318 ; D-669 A04/A09, D-671 A-P2, §2.4–2.7 ; D-668.

La dérivation pure, les dates effet/constat, la consolidation idempotente avant les mutations, la lecture sans écriture et l'absence de tâche de fond répondent à F06. Il reste à inscrire deux garanties déjà normatives :

- A04 précise que plusieurs échéances durant un repos ne sautent aucune prescription silencieusement. La formulation « date d'effet au premier jour actif » seule ne décrit pas ce cas. Le plan détaillé doit montrer comment la dérivation préserve les prescriptions et les événements, y compris après plusieurs échéances pendant une fermeture de l'application.
- A-P2 conserve le palier actif lors d'un changement de nature et recalcule le compteur depuis son activation, tandis que les transitions comptées sont postérieures au changement. Un seuil déjà satisfait au moment du changement ne doit pas réécrire des passages historiques sous une nature qui n'était pas en vigueur. Décrire la date d'application et la revalidation correspondantes dans le respect de l'arbitrage. Consolider avant de modifier la donnée source ; test de mutation du calendrier après des passages non encore constatés.

**Fermeture :** compléter les cas de recette F06/C15/A-P2 et les associer au lot 5. Ne pas rouvrir A-P2, A04, D-668 ni imposer un scheduler. La résolution de l'éventuelle portée des compteurs AR-2/3 est traitée par R2-02.

## 5. R2-06 — F11 : annotation résiduelle et consolidation normative

**Correction documentaire mineure à faire avec le delta de plan.**

Le diff confirme que les arbitrages sont inscrits et datés :
- D-669 A01 l.3666 : interrupteur dans les modales, symbole, fin existante non ferme ; `end_fixed=0` au plan l.258. La dernière phrase historique « Le moyen de marquer une échéance ferme reste à concevoir » est conservée mais non explicitement qualifiée de remplacée sur ce point. Annoter la phrase, en conservant son texte ; seul le rendu exact est ouvert.
- CE-PROG-02-C l.6525–6527 : ancienne mention « à compléter » barrée et annotée ; A-E1/A-E2 corrects.
- Bornage §1 l.16 : A-E3 ajouté ; pas de correction silencieuse ni seconde routine ; conforme.
- D-671 l.3745–3748 et Réconciliation §2.7 bis l.100–106 : A-P1 à A-P3 fidèlement ajoutés.
- D-630 l.3557 : AR-1 à AR-3 présents, libellé original conservé. Calendrier §1 l.18 : ancienne définition enrichie, attribution explicite à AR-2 et AR-3. Les autres interdictions non annotées doivent être traitées selon R2-02 ; garder la distinction actif/historique, ne pas réécrire tout le registre.

La présence du texte historique est voulue. Le défaut est seulement son maintien apparent comme règle active lorsqu'elle est contredite par un arbitrage ultérieur. Ne pas supprimer la traçabilité. La règle de fin ferme et les six arbitrages A-E/A-P ne sont pas à arbitrer à nouveau.

## 6. Inventaire indépendant des migrations et verdict F03

Vérification directe de `DATABASE_VERSION` : main@a8f26feb5e06899daf72fdf7cc95ed5a748353a3 = 45 ; feat/formats-presentation-champs = 49. Répertoire GitHub `src/infrastructure/database/migrations/`, comparaison des SHA de blobs :

| Migration | SHA du blob confirmé |
|---|---|
| 046 | aafe34783703aac047cba8a7d907a10dac07f43a |
| 047 | ee5303e02f10f7a8ad0425f1b977485297c636da |
| 048 | a5443da2d01b2d2a652be9930662201bc32da214 |
| 049 | fa7ab3216ec3804ebcf3c748f563829230b32ef9 |

Les quatre fichiers sont identiques sur les six références accessibles suivantes : feat/formats-presentation-champs, recette/agenda-axe-20261124, diag/tiroir-parametres-avances, diag/tiroir-suivi-surface-20261209, docs/analyse-soubresaut-composition-20261210, spike/e4-reanimated-deplacement. Les deux branches claude/admiring-babbage-5v0tzs et claude/media-cloud-comparaison portent le même 046, sans 047–049. Le répertoire main ne contient aucune de ces quatre migrations. feat/distance-lot-1-socle-exercice-libre est toujours inaccessible sous ce nom (API contents 404, aucun commit pour ce ref). Ne pas déclarer cette branche vérifiée.

T4 est suffisant au niveau directeur : recontrôle de main et des chaînes concurrentes, ordre d'intégration validé avec Hermann, attribution sans trou dans la chaîne applicable, renumérotation uniquement non fusionnée, nouveau contrôle avant fusion et replay depuis 45. Aucune attribution de numéro dans cette revue. Ne pas adopter 50 tant que 46–49 ne sont pas effectivement dans la chaîne qui précède le lot. L'affirmation d'absence de toute autre migration sur toutes les branches du dépôt n'est pas certifiée par cette lecture ciblée ; le contrôle T4 au codage demeure obligatoire. Cette limite ne rouvre pas F03.

## 7. Suite et critères de reprise

1. Corriger uniquement R2-01, R2-02, R2-03 et R2-06 dans le plan directeur et les passages normatifs réellement dépendants. Joindre les preuves (sections, lignes, tests planifiés). Pas de nouvelle analyse générale F01–F13.
2. Enregistrer R2-04 et R2-05 comme conditions obligatoires de fermeture avant le PLAN_APPROVED du lot 5, avec les chemins et tests manquants. Leur détail technique ne doit pas être développé ni anticipé au lot 1.
3. Mettre à jour la matrice de couverture seulement pour ces compléments. Les critères déjà présents E1–E4, D-631/632, M1–M8, P1–P9, B01–B24, C01–C22 et D-672 restent ; pas de nouvelle conception produit. Aucun nouvel arbitrage de Hermann sauf une éventuelle ambiguïté nécessaire strictement résiduelle avant le lot concerné.
4. Actualiser le tableau F01–F13 avec l'état réel et les preuves, vérifier les nouvelles annotations datées, les liens et les noms Unicode. Le rapport R2 est une preuve documentaire séparée ; ne pas fusionner sa branche.
5. Conserver le plan directeur en PLAN_READY_FOR_REVIEW à la remise. Contrôler le nouveau HEAD et fournir le delta exact. Après clôture des préalables, le plan du lot 1 doit identifier Issue/tranche Txx-Sxx, base Git réellement disponible, mode LOCAL/CLOUD, écrivain unique, et inventaire de migrations T4. Le PLAN_APPROVED du plan directeur ne vaut pas autorisation globale d'implémenter ; respecter l'autorisation lot par lot.

## 8. Limites et statut de publication

- Contrôle direct du plan et des cinq documents normatifs modifiés, des sources ciblées et du code indiqué ; pas un audit intégral de tous les documents ou de tous les fichiers applicatifs du dépôt.
- Revue des migrations par empreintes sur les références accessibles citées, pas d'exécution ni certification de l'ensemble des branches. Aucun test applicatif exécuté ; les tests mentionnés sont des exigences de recette.
- Aucun nouveau contrôle Figma interactif ni test physique ; précédent contrôle disponible ; rendu A-E2 reste à finaliser.
- Le rapport seul est publié sur une branche de preuve issue du candidat 547ef77090cbbacb0bff855f1d6634090109d5b7 ; aucune modification du plan, des spécifications, du code ou de Figma, aucune PR créée, aucun commentaire publié sur #475. Aucun réalignement ni fusion.
- Les compléments techniques demandés et les exemples arithmétiques ne sont pas de nouvelles décisions produit.

**[ChatGPT] PLAN_CHANGES_REQUESTED — candidat 547ef77090cbbacb0bff855f1d6634090109d5b7 — PR #475.** Les trois préalables du lot 1 restent partiellement ouverts. Le reste est approuvé sur le principe du plan directeur, avec les gates spécifiques indiquées. Aucune autorisation d'implémentation ni désignation d'écrivain/mode à ce stade.
