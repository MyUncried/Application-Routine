# [ChatGPT] PLAN_CHANGES_REQUESTED — PROGRAMME-PALIERS-PLAN-V2

**Date :** 10 décembre 2026  
**Mission :** revue indépendante du plan de développement « Programmes : phases, repos, bornage, écran, plan, paliers »  
**Protocole :** KODJO V1.3, `.github/AI_ORCHESTRATION.md`  
**Verdict : PLAN_CHANGES_REQUESTED — aucun lot autorisé en implémentation.**

Ce rapport matérialise la revue indépendante F01 à F13 communiquée par ChatGPT. Il est publié séparément du plan à la demande de Hermann pour transmission à Claude Code. Les demandes de correction sont des compléments du plan, non une autorisation d'implémenter, ni de modifier les arbitrages produit déjà rendus.

## 1. Référentiel effectivement contrôlé

| Élément | Résultat |
|---|---|
| Dépôt | MyUncried/Application-Routine |
| PR du plan | [#475](https://github.com/MyUncried/Application-Routine/pull/475), ouverte |
| Branche examinée | `plan/programmes-paliers-20261210-v2` |
| Candidate SHA | `f25fbec68478245c67b9442f4951906bd36d1ba0` |
| Baseline | `a8f26feb5e06899daf72fdf7cc95ed5a748353a3` |
| main à la revue et avant publication | `a8f26feb5e06899daf72fdf7cc95ed5a748353a3` |
| [Comparaison](https://github.com/MyUncried/Application-Routine/compare/a8f26feb5e06899daf72fdf7cc95ed5a748353a3...f25fbec68478245c67b9442f4951906bd36d1ba0) | 3 commits d'avance, 0 de retard, 3 fichiers documentaires |
| Code applicatif dans le delta | Aucun |
| Version SQLite à la baseline | 45, vérifiée directement |
| Figma | 11 nœuds consultés en lecture seule, état actuel accessible |
| Tests exécutés | Aucun : revue de plan, sans implémentation |

Les trois fichiers du delta sont le plan v2, le registre des décisions (confirmation des hypothèses de navigation D-672) et le rapport de vérification D-672. Le plan est en PLAN_READY_FOR_REVIEW. La publication sur une branche distincte ne change pas le HEAD de la PR #475 et n'autorise aucun travail applicatif.

### Sources normatives et de comparaison

Les références documentaires ci-dessous sont celles du candidate SHA, sauf mention explicite. Les lignes citées dans les constats sont celles de la version examinée, pas nécessairement celles d'une version ultérieure.

- [Protocole KODJO V1.3](https://github.com/MyUncried/Application-Routine/blob/f25fbec68478245c67b9442f4951906bd36d1ba0/.github/AI_ORCHESTRATION.md), notamment les barrières de revue, la désignation de l'écrivain, la vérification de la baseline, PRESERVE / CHANGE / FORBIDDEN et REWORK06.
- [Plan V2, 329 lignes](https://github.com/MyUncried/Application-Routine/blob/f25fbec68478245c67b9442f4951906bd36d1ba0/.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2.md).
- [Registre, chapitre 07](https://github.com/MyUncried/Application-Routine/blob/f25fbec68478245c67b9442f4951906bd36d1ba0/docs/Specifications-fonctionnelles/07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md) : D-628 à D-635, D-668 à D-672.
- [Calendrier, repos et phases](https://github.com/MyUncried/Application-Routine/blob/f25fbec68478245c67b9442f4951906bd36d1ba0/docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md) : exemples E1 à E4, mutations M1 à M8 et propositions P1 à P9 validées.
- [Bornage des routines](https://github.com/MyUncried/Application-Routine/blob/f25fbec68478245c67b9442f4951906bd36d1ba0/docs/KODJO-Programme-bornage-routines-2026-12-10.md) : B01 à B24, O1/O2/O3/O6 tranchés par D-669 A11.
- [Réconciliation des paliers](https://github.com/MyUncried/Application-Routine/blob/f25fbec68478245c67b9442f4951906bd36d1ba0/docs/KODJO-Paliers-reconciliation-2026-12-10.md) : D-671, §§ 2.1–2.9.
- [Chapitre 13 — Contrats d'écran](https://github.com/MyUncried/Application-Routine/blob/f25fbec68478245c67b9442f4951906bd36d1ba0/docs/Specifications-fonctionnelles/13%20%E2%80%93%20Contrats%20d%E2%80%99%C3%A9cran.md) : CE-PROG-02 (livré), CE-PROG-02-C et CE-PROG-04 (cible).
- [Chapitre 10 — Règles métier](https://github.com/MyUncried/Application-Routine/blob/f25fbec68478245c67b9442f4951906bd36d1ba0/docs/Specifications-fonctionnelles/10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md).
- [Chapitre 12 — Architecture](https://github.com/MyUncried/Application-Routine/blob/f25fbec68478245c67b9442f4951906bd36d1ba0/docs/Specifications-fonctionnelles/12%20%E2%80%93%20Architecture%20technique.md).
- [DSF Programmes](https://github.com/MyUncried/Application-Routine/blob/f25fbec68478245c67b9442f4951906bd36d1ba0/docs/DSF-PROGRAMMES-2026-11-23.md).
- Revue indépendante documentaire précédente, commit `75bd7c1099fe8557dd1b417795433dea99f40b33`, rapport `2026-12-10_PROGRAMMES-PHASES-PALIERS-REVUE-INDEPENDANTE.md` : constats B01–B06, I01–I08, M01–M02 et scénarios C01–C22.
- Figma G6RY5Ebhgwb4AHIOYDwwvg, page Prototype MVP (510:101), nœuds D-633.

Contrôle ciblé du code à la baseline : `src/domain/programs/Program.ts`, `src/features/programs/ProgramService.ts`, `src/domain/planning/occurrences.ts`, `src/domain/planning/occurrenceExecutions.ts`, `src/features/execution/ExecutionService.ts`, `src/features/execution/ExecutionScreen.tsx`, `src/domain/sessions/sessionSnapshot.ts`, `src/infrastructure/database/constants.ts`. Cette lecture indépendante ne constitue pas un audit complet du code ni une exécution de tests.

### Arbitrages imposés à la revue

- A-E1, A-E3 et A-P1 à A-P3 sont validés par Hermann. Le libellé du plan qui laisse les A-P1 à A-P3 ouverts doit être actualisé ; ne pas les resoumettre à arbitrage.
- A-E2 est à intégrer dès les lots 1 et 3 : échéance ferme ; interrupteur dans les modales de date de fin et de durée ; symbole ou astérisque pour la signaler. Le rendu exact est en conception dans une autre session de Hermann. Seule la partie correspondante du lot 3 attend cette maquette.
- D-635 : bornage strict, « Ajuster les dates » / « Annuler », aucune segmentation automatique ni création d'une seconde routine.
- D-669/A11 : O1/O2/O3/O6 validés, même séance de référence le même jour pour une collision.
- D-670 : M1 à M8, P1 à P9, choix sur la durée de phase, fin anticipée et fractions.
- D-668 : une transition réelle = un palier, sans valeur N ; dernier palier maintenu.
- D-671 : planification par palier reportée au lot 6 ; démarrage différé et retour arrière hors premier lot.
- D-672 : comptage et navigation, deux hypothèses supplémentaires confirmées. Pas de nouvel arbitrage sur ces règles.

## 2. Constats bloquants

### F01 — Conservation effective du calendrier historique

**Gravité : bloquant — lot 1.**

**Sources :** plan V2 l.70–89, l.182–199 ; D-536 ; D-670/P8 ; Calendrier §5 ; `src/domain/planning/occurrences.ts` l.208–255.

Le modèle proposé stocke le réglage de repos courant dans `programs` (`rest_days`, `rest_every`, `rest_every_unit`, `rest_integration`). Or les occurrences ordinaires sont calculées dynamiquement à partir des paramètres enregistrés. Après une modification de repos, le seul réglage courant ne suffit pas à garantir la reproduction du calendrier ancien.

**Cas probant :**

| Période | Réglage |
|---|---|
| Semaines 1 à 5 | 2 jours de repos tous les 10 jours |
| À partir de la semaine 6 | 3 jours de repos tous les 14 jours |

Après fermeture et réouverture de KODJO, les jours actifs et les repos des cinq premières semaines doivent être restitués à l'identique. La protection concerne également les séances prévues mais non réalisées, qui peuvent ne posséder aucun instantané d'exécution. P8 interdit également la modification de la journée en cours.

Le même risque existe pour les dates effectives des phases, leurs transitions et le calcul des volumes historiques après une modification de durée.

**Correction demandée :** compléter le plan par un mécanisme permettant de restituer le calendrier effectivement applicable dans le passé : version datée des réglages, conservation de segments calendaires effectifs ou solution équivalente. Ne pas imposer une structure SQLite non nécessaire ; l'implémentation est à proposer par Claude. Démontrer comment l'historique des repos, phases, transitions et prescriptions est conservé malgré les changements prospectifs.

**Critères de fermeture :**
- modification, ajout et suppression d'un repos en cours de programme, avec effet à partir de demain ;
- réouverture/rechargement : jours passés et journée en cours inchangés, y compris les occurrences non exécutées ;
- modification d'une phase : historique effectif et occurrences engagées préservés ;
- aucune réécriture des exécutions ou occurrences passées/commencées.

### F02 — Filtrage des occurrences pendant les repos

**Gravité : bloquant — lot 1.**

**Sources :** plan V2 l.88–89 ; D-630 ; D-536 ; D-670/P8 ; `occurrences.ts`, `effectiveOccurrence` et `collectOccurrences` l.156–255.

Le plan affirme qu'une routine rattachée ne produit aucune occurrence un jour de repos. Cette règle est juste mais son intégration au moteur partagé n'est pas suffisamment décrite.

Le code existant :
- produit les dates à partir de la récurrence ;
- incrémente le rang pour la rotation ;
- applique les exclusions et les groupes de modifications manuelles ;
- résout la date et l'heure effectives ;
- restitue aussi des occurrences déplacées, ajoutées ou commencées qui ne sont plus produites par la récurrence ;
- conserve certaines traces d'occurrences supprimées.

Un filtre appliqué seulement aux dates de récurrence ne couvrirait donc pas toutes les occurrences. Un filtre appliqué sans distinction après résolution pourrait effacer une occurrence protégée ou modifier le rang de rotation.

**Correction demandée :** préciser où s'applique la règle de repos par rapport à la date effective, aux exceptions, à la rotation et à la protection des occurrences. Identifier comment le contexte programme/calendrier est transmis au moteur existant et partagé par les services qui en dépendent. Ne pas introduire plusieurs implémentations indépendantes du même calcul.

**Critères de fermeture :** tests de récurrence normale, occurrence déplacée vers/hors d'un repos, occurrence ajoutée, occurrence commencée, traces supprimées, rotation et rappels ; cohérence Agenda/Journal/Plan/statistiques. Préserver les routines sans programme. Si un cas d'exception révèle une ambiguïté produit réelle, l'isoler au lieu d'inventer une règle.

### F03 — Coordination des numéros de migration

**Gravité : bloquant avant toute migration.**

**Sources :** plan V2 l.54, l.180 et l.242 ; `src/infrastructure/database/constants.ts` ; protocole V1.3.

Le plan indique à la fois que les versions 46 à 49 sont utilisées sur des branches concurrentes et que le numéro sera « version de main + 1 ». Main est à 45 ; sans coordination, cette formule peut conduire à reprendre 46.

| Référence vérifiée | Résultat |
|---|---|
| main à la baseline | DATABASE_VERSION = 45 |
| feat/formats-presentation-champs | DATABASE_VERSION = 49 |
| feat/distance-lot-1-socle-exercice-libre | Ref inaccessible sous ce nom au moment du contrôle |

Les affectations individuelles 46 à 48 n'ont pas toutes été démontrées indépendamment. Il ne faut donc pas déclarer la totalité des réservations comme vérifiées.

**Correction demandée :** conserver l'arbitrage « numéro fixé au codage », mais ajouter un protocole de coordination : état de main, inventaire des migrations concurrentes réellement en cours, ordre d'intégration, réservation/renumérotation contrôlée lorsque nécessaire, vérification avant fusion. La formule main + 1 est utilisable seulement lorsque cette coordination garantit l'absence de conflit. Ne pas prendre arbitrairement 50 si les migrations intermédiaires ne sont pas dans la chaîne applicable.

**Critères de fermeture :** preuve de la version de départ et de l'absence de collision avant chaque migration ; chaîne complète rejouée avec données existantes ; aucune migration antérieure réécrite, aucune modification des occurrences protégées/exécutions.

### F04 — Modifications atomiques du programme et de ses routines

**Gravité : bloquant — lots 1, 2 et 3.**

**Sources :** D-635 ; D-669/A07 et A11 ; D-670/M6 et M7 ; plan V2 l.79–98 et l.106–112 ; `ProgramService.ts` : `updateProgram` l.150–165, `applyRoutineChanges` l.198–214, `discardModalWork` l.240–247.

Une modification de programme peut changer simultanément la fin, les phases, les repos, les bornes liées, les occurrences futures et les rappels. Le plan décrit les conséquences, mais ne précise pas suffisamment la transaction d'édition et les interfaces entre les lots.

Exemple : l'utilisateur configure un repos inséré, qui prolonge le programme et deux routines dont la fin est liée ; il annule ensuite l'édition. Aucun changement de programme, de bornes de routine, d'occurrence ou de rappel ne doit subsister.

Le cas d'un échec au milieu d'un enregistrement doit également être traité. L'existant comporte des écritures distinctes de programme et de rattachement ; l'ancien mécanisme d'annulation doit être préservé ou remplacé à résultat observable équivalent, pas considéré comme une transaction démontrée.

**Correction demandée :** définir la frontière entre projection du brouillon, calcul des conséquences, confirmations, validation, persistance atomique et actualisation des rappels après validation. Décrire le traitement des échecs et de la reprise, sans annoncer que les effets externes du planificateur de rappels participent à une transaction SQLite. Définir les interfaces attendues du lot 1 par le lot 2, sans implémenter prématurément le bornage dans le lot 1.

**Critères de fermeture :** annulation et erreur de persistance sans mutation partielle ; confirmation d'un raccourcissement avec retrait d'occurrences ; gestion du brouillon avant Terminer la phase ; succès avec projection, bornes et rappels cohérents ; protection D-536. Décrire le comportement intermédiaire entre deux PR afin que chaque lot soit intégrable sans exposer de comportement incohérent.

### F05 — Application du palier avant la préparation de l'exécution

**Gravité : bloquant pour le lot 5.**

**Sources :** D-671 §2.3 ; D-536 ; plan V2 l.148–160 ; code à la baseline.

| Fichier | Ligne | Évidence indépendante |
|---|---:|---|
| ExecutionService.ts | 213 | prepare(sessionId) |
| ExecutionService.ts | 216 | createSessionSnapshot(session) |
| ExecutionService.ts | 227 | start(prepared, occurrence?) |
| ExecutionScreen.tsx | 242 | service.prepare(sessionId) |
| ExecutionScreen.tsx | 490 | service.start(prepared, link ?? undefined) |
| ExecutionScreen.tsx | 570 | Préparation de plusieurs séances d'un parcours, service.prepare(id) |

Le diagnostic du plan est confirmé : le contenu est figé avant que le lien d'occurrence soit actuellement transmis au service. Il faut introduire l'OccurrenceLink avant le figement, mais couvrir tous les chemins de préparation.

**Flux cible à planifier :**

Séance de référence + contexte d'occurrence → résolution du palier applicable → application des seuls paramètres suivis → contrôle des incompatibilités → createSessionSnapshot → compilation → exécution existante.

L'OccurrenceLink contient la routine, la clé d'occurrence d'origine et le rang de séance. La date effective et l'identité de la séance doivent être résolues dans le respect des règles d'occurrence, et non déduites seulement de la date contenue dans sa clé.

**Correction demandée :** compléter le plan avec les chemins de préparation/lancement et les tests associés :
- séance libre depuis le catalogue, sans lien ;
- séance depuis l'Agenda ;
- rattrapage d'une occurrence ;
- parcours à plusieurs séances et préparation de son aperçu ;
- écran Avant la séance et cohérence de son aperçu ;
- reprise d'une exécution interrompue, sans reconstituer son instantané ;
- occurrence déjà commencée : préserver la prescription applicable ;
- identité du lien utilisé dans prepare et dans start ; empêcher une préparation pour une occurrence suivie d'un lancement pour une autre.

La séance de référence reste inchangée. Le moteur générique d'exécution ne doit pas être modifié uniquement pour appliquer les valeurs de palier. Le changement de signature et le raccordement des services sont autorisés dans le plan du lot 5, pas avant.

### F06 — Évaluation paresseuse des franchissements

**Gravité : bloquant pour le lot 5.**

**Sources :** plan V2 l.141–148 et l.244 ; D-668 ; D-669/A04 ; D-671 §§2.5 et 2.7.

L'évaluation à la lecture, sans tâche de fond, est techniquement pertinente. Elle doit toutefois restituer les événements intervenus pendant l'absence de l'utilisateur.

| Événement | Palier applicable |
|---|---|
| 1er octobre | P1 |
| 8 octobre, transition réelle | P2 |
| 15 octobre, transition réelle | P3 |
| 18 octobre, réouverture | P3 |

Il ne faut ni rester en P1, ni passer seulement à P2, ni dater rétroactivement les deux événements au 18 octobre. Le même risque concerne les échéances temporelles. Une reprise de la même phase après repos ne constitue pas une transition ; le dernier palier reste en place. D-669 A04 interdit de sauter silencieusement une prescription à cause d'échéances pendant un repos.

**Correction demandée :** préciser la distinction date effective/date de constatation, la reconstitution chronologique des événements, leur persistance sans doublon et le traitement de lectures concurrentes. Définir comment le compteur respecte les périodes de repos intégré/inséré et le changement de nature A-P2, en préservant les prescriptions historiques. Examiner la compatibilité avec `ExecutionService.prepare`, actuellement sans persistance d'exécution ; ne pas créer une exécution lors d'une simple lecture ni introduire un scheduler de fond.

**Critères de fermeture :** plusieurs transitions non observées, échéance pendant repos, reprise après repos sans transition, lectures répétées/concurrentes, dernier palier, changement de règle, redémarrage de l'application et protection de l'historique.

## 3. Constats importants

### F07 — Complétude du modèle de données et de la matrice des paliers

**Sources :** D-671 §§2.2–2.6 ; plan V2 l.135–153 et l.191–194 ; CE-PROG-04.

Le modèle proposé couvre les valeurs explicites, la nature et le journal de passage. Il ne démontre pas comment il conserve les exigences suivantes :

| Exigence | Source |
|---|---|
| Référence d'époque des paliers passés | D-671 §2.4 |
| Paramètre ajouté en cours, sans valeur déduite dans les paliers passés | D-671 §2.4 |
| Ancienne et nouvelle référence, changement signalé | D-671 §2.6 |
| Traçabilité de la modification du palier actif | D-671 §2.4 |
| Incompatibilité et exécution sans le paramètre, confirmée et tracée | D-671 §2.5, §2.6 et A-P3 |
| Identité stable des éléments et des paliers | D-671 §2.2 |

Le journal du plan ne contient pas de données explicites retraçant les valeurs concernées par un alignement. Il faut aussi couvrir les opérations de matrice déjà validées : copie de la référence à la création du premier palier, copie du précédent à l'ajout, insertion et suppression autorisées, absence de réorganisation libre, interdiction de supprimer un palier actif/passé, valeurs passées en lecture seule, référence non modifiable directement depuis la matrice.

**Correction demandée :** compléter les besoins fonctionnels et leur traçabilité dans le plan du lot 5 ; proposer le mécanisme de conservation au niveau approprié sans figer prématurément une structure SQLite. Réutiliser la priorité des valeurs explicites et le référentiel éligible réconcilié ; aucune modification structurelle de séance par palier.

### F08 — Interaction avec Distance et GPS

**Sources :** plan V2 l.160 et l.243 ; D-671 §2.6 ; CE-PROG-04 ; référentiel retenu de #464/D-666.

Repartir d'un main à jour est nécessaire mais ne suffit pas : le lot 5 doit vérifier le référentiel réellement applicable des paramètres d'exécution au moment de son lancement.

| Paramètre | Traitement |
|---|---|
| Objectif en durée | Éligible |
| Objectif en répétitions | Éligible |
| Objectif en distance | Éligible lorsque Distance est disponible |
| Unité et mode d'exécution | Respecter les contraintes de référence et le mode existant |
| GPS | Non éligible |
| Mode de mesure GPS/déclaratif | Non éligible |
| Structure de la séance | Inchangée |
| Répétition et grille des séances | Lot 6 seulement |

**Correction demandée :** ajouter une vérification de compatibilité au lancement du lot 5 avec la baseline exacte de Distance/Formats et des paramètres éligibles, ainsi que des tests sur les types effectivement disponibles. Ne pas anticiper une fonctionnalité Distance non intégrée à ce moment. Toute évolution du périmètre approuvé exige la revalidation prévue par V1.3.

### F09 — Recouvrement des routines : B16 incomplet

**Sources :** D-635 ; D-669/A11 ; matrice Bornage B14–B16, B22 et B23 ; plan V2 l.98 et l.189.

Le seuil « même séance de référence le même jour » est correct et n'est pas à rouvrir. Le choix « Garder les deux » doit être mémorisé pour les occurrences concernées (B16). Le tableau des migrations prévoit encore un contenu à préciser.

**Correction demandée :** intégrer au lot 2b la résolution, la mémorisation et la réévaluation des collisions après modification des dates, de la fréquence ou de la composition. Ne pas présenter en boucle une collision déjà acceptée et inchangée ; distinguer recouvrement informatif de périodes, collision effective et historique. Ne supprimer ni fusionner automatiquement. Le détail technique pourra être fixé dans le plan propre du lot 2b.

### F10 — Couverture des tests à rendre traçable

**Sources :** plan V2 l.201–237 ; scénarios C01–C22 de la revue précédente ; E1–E4, P1–P9, M1–M8, B01–B24 ; D-672 ; A-E1/A-E2/A-E3 et A-P1 à A-P3.

La couverture annoncée est globalement bonne, notamment les exemples du calendrier et des phases, les tests de migration, les primitives natives et la non-régression des routines sans programme. Il faut toutefois une matrice explicite scénario → lot → niveau de test → attendu → preuve. Ne pas considérer une référence générique à un ensemble de scénarios comme sa couverture démontrée.

| Scénario ou règle | Complément |
|---|---|
| C17 | Modification de référence, alignement, incompatibilité, historique |
| C18 | Affecter explicitement au lot 6, pas au lot 5 |
| C19 | Détachement et suppression de phases : conversion en Manuel ; retour arrière reporté |
| C22 | Interdiction de changer de mode dès occurrence passée ou commencée, même si aucune exécution passée |
| A-P1 | Parcours : toutes ses séances complétées vs une partie seulement |
| A-P2 | Changement de nature, palier actif conservé, compteurs et transitions selon règle validée |
| A-P3 | Élément suivi supprimé de la référence, signalement, confirmation et trace si exécution sans paramètre |
| P9 | Conversion jours/semaines sans arrondi |
| A-E1 | Activation d'Enregistrer et brouillon invalide/identique |
| A-E2 | Échéance ferme, option incompatible indisponible et explication ; rendu à valider séparément |
| A-E3 | Routines historiques déjà hors période, sans correction silencieuse par migration, dialogue lors de modification |
| D-672 | Marques, séances complétées, agrégats, couleurs, qualifications de durée, sélection/navigation |

La couverture D-672 inclut une marque par séance d'un parcours, supprimée en gris hors des deux compteurs, partielle, arrêtée, non terminée, semaine entièrement en repos, semaine en cours/à venir, durée estimée qualifiée et durée réelle des séances complétées. Vérifier la priorité de la vue mémorisée, la période initiale, les plages 6/13 semaines, le pas d'une semaine pour les deux frises, le pas d'un mois du calendrier, les bornes, la conservation de sélection et son effacement après suppression.

B06/B07 (segmentation) sont sans objet : la non-création d'une deuxième routine est une exigence de non-régression. B10/B11/B13 doivent être testés comme règles désormais validées par A11, pas comme propositions ouvertes. B20/B24 et leurs interactions avec les paliers sont à répartir entre lots 2 et 5.

Les scénarios de F01 à F06 doivent compléter cette matrice. Tests physiques pour les gestes, primitives natives, marges de défilement, rappels et lancement sur iPhone ; ne pas les remplacer par une suite Jest verte.

### F11 — Échéance ferme et conditions d'enregistrement

**Sources :** A-E1/A-E2 ; D-669/A01 ; D-670 ; CE-PROG-02-C l.6505–6525 ; plan V2 l.85–87, l.104, l.182–199, l.269–273.

A-E2 est correctement intégré dans le lot 1 et dans le lot 3, avec la dépendance au rendu Figma de Hermann. Le tableau des migrations ne contient cependant ni l'indicateur d'échéance ferme ni le traitement initial des programmes existants. A-E1 reste « à compléter » dans le contrat d'écran l.6525 alors que Hermann l'a validé.

**Correction demandée :** compléter le modèle fonctionnel, la proposition de migration (indicateur, valeur initiale justifiée par les règles existantes ou décision si réellement nécessaire) et le contrat CE-PROG-02-C. Propager A-E1 et A-E3 ainsi que les A-P1 à A-P3 validés, plutôt que conserver ces arbitrages uniquement dans le plan. Conserver A-E2 : interrupteur dans les modales de date de fin et de durée, symbole/astérisque, option qui déplacerait l'échéance indisponible et raison expliquée. Ne pas inventer le rendu exact, qui attend Hermann.

Cette dépendance visuelle ne bloque que la partie correspondante du lot 3, pas les lots 1 ou 2.

### F12 — Périmètres, dépendances et barrières par lot

**Sources :** plan V2 l.60–65, l.162–176 ; protocole V1.3 l.38–39 et l.67–73 ; D-630 ; D-669 P1/P3 ; D-671.

Le découpage est pertinent et son principe est accepté :

| Lot | Périmètre |
|---|---|
| 1 | Modèle, calendrier, phases, repos et occurrences |
| 2 | Bornage strict |
| 3 | Écran du programme |
| 4 | Trois vues du plan |
| 2b | Recouvrements, PR séparée ; parallélisme possible sous réserve de coordination Git |
| 5 | Paliers : paramètres d'exécution uniquement |
| 6 | Planification par palier, plan détaillé propre après lot 5 |

Le plan prévoit une PR et une Issue par lot, avec rapport et validation visuelle pour les lots 3, 4, 5. Il faut cependant préciser les critères de sortie et les dépendances obligatoires par lot. Le lot 5 dépend du calendrier, du bornage et de l'intégration de l'écran ; ses interactions avec le lot 2b doivent être explicitées. Une fonction du lot 5 ne doit pas anticiper les modifications de fréquence/rotation propres au lot 6. Les éléments Planification de PROG 14/14b ne sont pas à réaliser au lot 5.

Le repos ponctuel est déclaré hors périmètre dans le plan (l.170), alors que D-630 le prévoit. Ne pas tirer une décision fonctionnelle de la seule absence de point d'entrée Figma : tracer le report et sa justification, en vérifiant qu'il est compatible avec le périmètre autorisé ; soumettre à Hermann uniquement s'il s'agit d'une véritable décision de périmètre non encore rendue.

**Correction demandée :** fournir une table de dépendances, préconditions, critères de recette et gates de revue par lot ; préciser comment chaque lot demeure intégrable et testable indépendamment. Les numéros Txx-Sxx, HEAD, mode et écrivain devront être désignés avant chaque autorisation d'écriture. L'approbation du plan directeur ne vaut pas autorisation globale d'implémentation.

## 4. F13 — Compléter PRESERVE / CHANGE / FORBIDDEN

**Sources :** plan V2 l.248–263 ; REWORK06 ; D-628 à D-635, D-668 à D-672 ; D-536 ; D-671.

La liste existante est une bonne base, à compléter sans supprimer ses protections.

| Élément | Classification |
|---|---|
| Catalogue, duplication/suppression, suivi douleur et consentement | PRESERVE, sauf les changements explicitement autorisés |
| Identité des routines et occurrences historiques | PRESERVE |
| Séance de référence et paramètres non suivis | PRESERVE |
| Lancement libre hors routine | PRESERVE |
| Planification et rappels sans programme | PRESERVE |
| Rotation et exceptions existantes | PRESERVE |
| Reprise d'une exécution depuis son instantané | PRESERVE |
| Appartenance historique executions.program_id | PRESERVE |
| Choix de vue mémorisé hors brouillon | CHANGE, lot 4 |
| Résolution de prescription avant instantané | CHANGE, lot 5 |
| Segmentation automatique/création d'une seconde routine | FORBIDDEN |
| Phases parallèles ou chevauchantes | FORBIDDEN |
| Retour de la modale D-631 | FORBIDDEN |
| Choix d'un jour de référence des semaines calendaires | FORBIDDEN |
| Pincement pour changer la vue | FORBIDDEN |
| Fin manuelle comme paramètre de phase | FORBIDDEN (l'action Terminer reste) |
| Confirmation supplémentaire des passages automatiques de palier | FORBIDDEN |
| Bornes de routine liées à une phase | FORBIDDEN |
| Modification structurelle par palier | FORBIDDEN |
| Anticipation du lot 6 et autres fonctionnalités reportées | FORBIDDEN |
| Réécriture du passé ou d'une occurrence commencée/exécution | FORBIDDEN |
| Remplacement des primitives natives par un composant maison sans arbitrage | FORBIDDEN |

Les primitives natives (calendrier, roue native `@expo/ui`, dialogues natifs) sont correctement identifiées. REWORK06 reste impératif. L'hypothèse de faisabilité de la roue native à deux colonnes reste à vérifier au lot 3 ; son éventuelle difficulté ne constitue pas une autorisation de la remplacer. Le plan détaillé de chaque lot doit expliciter ses protections et le rapport d'implémentation doit démontrer leur conservation.

## 5. Contrôle Figma en lecture seule

Fichier G6RY5Ebhgwb4AHIOYDwwvg, page Prototype MVP, état accessible au moment de la revue. Les nœuds ont été retrouvés et les textes visibles contrôlés. Il ne s'agit pas d'une validation d'interaction ni d'une recette sur appareil.

| Nœud | Résultat |
|---|---|
| 12848:47314 — PROG 13 État vide | Structure textuelle conforme au principe : nom, trois blocs, sans phase, invitation, Enregistrer |
| 14232:25861 — PROG 16 Sans phase | Structure conforme |
| 14068:26247 — PROG 17 Avec phases | Durée, volume, suppression, repos et phases représentés |
| 14171:25857 — PROG 18 Détail routine | Écart précédent corrigé : « du 29 sept. au 12 oct. », et non « à la transition de phase » |
| 14207:25691 — PROG 19 Frise au jour | Structure conforme ; Terminer la phase |
| 14227:25776 — PROG 20 Frise à la semaine | Structure conforme |
| 14259:25942 — PROG 21 Calendrier | Structure conforme |
| 13973:25338 — PROG 14 Matrice | Confirmation supplémentaire supprimée ; les paramètres de planification visibles relèvent du lot 6 |
| 13993:25406 — PROG 14b Paramètres suivis | Structure conforme ; répétition/grille réservées au lot 6 |
| 14177:25942 — Planification avec paliers | Accès et synthèse représentés ; bornes en dates |
| 12848:47353 — PROG 13b Consentement | Parcours existant représenté |

Aucun besoin de redesign n'est identifié. Le rendu exact d'A-E2 reste en conception par Hermann ; il n'est pas certifié. Aucun état de maquette ne doit être interprété comme une règle fonctionnelle absente des décisions. Aucun nœud modifié.

## 6. Synthèse de conformité

| Axe contrôlé | Verdict | Référence de correction |
|---|---|---|
| D-628 à D-635 | PARTIELLEMENT CONFORME | F01/F02/F04/F09/F11/F12 |
| D-668 à D-672 | PARTIELLEMENT CONFORME | F04/F05/F06/F07/F10/F11 |
| Réconciliation de la PR #464 | CONFORME sur le principe | F07/F08 pour l'intégration |
| Découpage et PR séparées | CONFORME sur le principe | F12 |
| Protection de l'historique | Mécanisme insuffisamment défini | F01/F02/F04/F05/F06/F07 |
| Migrations | Coordination insuffisante | F03/F11 |
| Intégration de l'exécution | Approche correcte, couverture incomplète | F05/F06/F08 |
| Tests | À compléter | F10 |
| PRESERVE / CHANGE / FORBIDDEN | À compléter | F13 |
| Primitives natives — REWORK06 | CONFORME dans l'intention du plan | Faisabilité et preuves au lot concerné |
| Figma | CONFORME sur les structures et libellés contrôlés | Rendu A-E2 et interaction non vérifiés |

## 7. Instructions de correction et de reprise à Claude Code

1. Vérifier le HEAD de la PR #475, le contexte de travail Git et les sources de vérité. Ne pas réaligner spontanément le worktree ; en cas de divergence, appliquer les règles V1.3.
2. Corriger le plan V2 sur sa branche de travail. Répondre à **F01 à F13** par identifiant, avec la preuve de correction (section et ligne du plan révisé, référence normative ou code).
3. Priorité F01–F04 avant toute autorisation du premier lot. Les détails F05–F08 peuvent être affinés au plan propre du lot 5, à condition que leurs exigences, risques, critères de fermeture et gates soient explicitement intégrés au plan directeur.
4. Mettre à jour uniquement les passages normatifs nécessaires aux arbitrages déjà rendus (A-E1/A-E2/A-E3 et A-P1 à A-P3, notamment CE-PROG-02-C). Conserver la traçabilité ; ne pas transformer une suggestion technique du réviseur en décision produit.
5. Conserver les décisions D-633, D-634, D-635, D-668 à D-672 et le découpage des deux lots de paliers. Ne pas rouvrir les arbitrages validés ; ne pas réintroduire segmentation, confirmation supplémentaire, fin manuelle de phase, choix du jour fixe, modale D-631 ou pincement.
6. Fournir la matrice de couverture E1–E4, D-631/632, M1–M8, P1–P9, B01–B24, C01–C22, D-672 et arbitrages A-E/A-P, avec affectation par lot et critères attendus.
7. Actualiser le registre de suivi des constats de la revue précédente, les dépendances, risques, migrations et protections du plan. Distinguer « corrigé », « à approfondir avant le lot », « reporté » et « nécessite un arbitrage ».
8. Ne pas modifier le code, n'exécuter aucune migration, ne pas modifier Figma et ne pas fusionner la PR. Le travail autorisé par ce verdict est la correction du plan et la consolidation documentaire ciblée, selon le contexte autorisé par Hermann.
9. Soumettre le nouveau HEAD et les preuves de correction en PLAN_READY_FOR_REVIEW. Attendre la revue indépendante. Le passage à IMPLEMENTING exige un PLAN_APPROVED explicite identifiant le lot, la base Git, le mode et l'écrivain, après contrôle des préconditions de V1.3.

## 8. Limites et statut

- La version 45 de main et la version 49 de la branche Formats ont été directement vérifiées. La branche Distance citée n'était pas accessible sous ce nom ; les affectations individuelles 46–48 ne sont pas toutes confirmées. F03 demande précisément la coordination et les preuves requises.
- Figma a été consulté en lecture seule sur son état actuel ; les interactions, le rendu final A-E2 et la recette physique restent non vérifiables à ce stade.
- Aucun test n'a été exécuté ; le plan ne contient pas de code nouveau. La revue n'est pas une validation des futures migrations ni de l'implémentation.
- Aucun fichier du plan ou document normatif n'a été modifié par le réviseur ; aucune PR créée, aucun commentaire publié sur #475. Le présent rapport est le seul fichier ajouté pour sa publication sur une branche séparée.
- Les exemples et mécanismes proposés dans les constats servent à préciser les critères de correction. Ils n'introduisent pas de nouvelles décisions produit.

**[ChatGPT] PLAN_CHANGES_REQUESTED — PR #475 — candidate `f25fbec68478245c67b9442f4951906bd36d1ba0`**

Le principe du découpage est accepté, mais les corrections F01 à F13 sont nécessaires. Aucun lot n'est autorisé en implémentation. Aucune désignation de mode ou d'écrivain pour une implémentation n'est accordée par ce verdict.
