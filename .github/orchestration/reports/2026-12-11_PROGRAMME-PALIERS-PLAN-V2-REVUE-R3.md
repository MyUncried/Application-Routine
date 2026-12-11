# [ChatGPT] PLAN_CHANGES_REQUESTED — contre-vérification R3, PR #475

**Date :** 11/12/2026 — protocole KODJO V1.3.  
**Verdict : PLAN_CHANGES_REQUESTED**, limité à trois précisions résiduelles dans T1–T3. Les mécanismes directeurs sont acceptés. R2-04 et R2-05 sont clos au niveau directeur par leur inscription comme préalables bloquants du lot 5 ; R2-06 est clos. Aucun développement ni migration autorisé par cette revue. Ne pas reprendre la revue générale F01–F13.

## 1. Référentiel effectivement vérifié

- Dépôt : MyUncried/Application-Routine ; [PR #475](https://github.com/MyUncried/Application-Routine/pull/475), ouverte, non fusionnée.
- Branche : plan/programmes-paliers-20261210-v2.
- Candidat : `f51f0cde9c73fe25c43dd6efb3e06396096873a0`, HEAD de la PR directement confirmé.
- Baseline : main@`a8f26feb5e06899daf72fdf7cc95ed5a748353a3`, directement confirmée inchangée.
- [Delta depuis R2](https://github.com/MyUncried/Application-Routine/compare/547ef77090cbbacb0bff855f1d6634090109d5b7...f51f0cde9c73fe25c43dd6efb3e06396096873a0) : 1 commit d'avance, 0 de retard, 5 fichiers modifiés (plan et quatre documents normatifs), aucun fichier applicatif.
- [Rapport R2 de référence](https://github.com/MyUncried/Application-Routine/blob/af9b4412224719495a5e4943c234fb977e3e80d8/.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2-REVUE-R2.md).
- [Plan révisé R3](https://github.com/MyUncried/Application-Routine/blob/f51f0cde9c73fe25c43dd6efb3e06396096873a0/.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2.md), 576 lignes de contenu et une ligne terminale vide.
- Lecture directe des quatre documents normatifs modifiés, comparaison des lignes avec R2 : registre 07 ; chapitre 10 ; chapitre 13 ; Calendrier. Lecture ciblée de la réconciliation des paliers §2.3–2.4 et des règles calendaires M1–M8/P1–P9.
- Code relu à main@a8f26feb : ExpoDatabase.ts l.39–71 ; PlanningService.ts l.156–184, l.265–297, l.699–710 ; ExecutionService.ts l.210–258 ; ExecutionScreen.tsx l.478–490 ; SqliteExecutionRepository.ts l.89–131. Pour le rang, l'auto-rattachement et les rappels, preuves directement contrôlées dans R2 au même SHA, complétées par les lectures ciblées ci-dessus.
- Calcul indépendant des exemples R2-01a à e par marche arithmétique ; aucune exécution de code applicatif ni de test du futur moteur.
- Aucun nouveau contrôle Figma : le delta est exclusivement documentaire, aucune demande de modification visuelle, le rendu A-E2 reste attendu pour la seule partie concernée du lot 3.
- Les lignes du plan désignent ce candidat. Les lignes du code désignent la baseline.

**Arbitrages préservés :** A-E1 à A-E3, A-P1 à A-P3, D-635, D-668 à D-672, AR-1 à AR-3 ; rang de rotation inchangé par le filtre de repos. Aucune réouverture de la segmentation, du repos ponctuel reporté ou du périmètre des paliers.

## 2. Résultat des six contre-vérifications

| Constat R2 | Évidence | Statut R3 |
|---|---|---|
| R2-01 — Calendrier composé | Plan T1 l.88–129, migration l.360, matrice l.414–419 | PARTIELLEMENT CONFORME : marche, ancrage et exemples conformes ; préciser la formulation des transitions/fractions et la protection des mutations (R3-01). |
| R2-02 — AR-2/AR-3 | T2 l.131–148, lot 4 l.265, tests l.420–423 ; annotations normatives vérifiées | CONFORME sur les exceptions, rappels, rang et comptage du Plan. Réserve ciblée sur le retour manuel au jour d'origine (R3-02). Q5-1 correctement reportée. |
| R2-03 — Transaction | T3 l.150–183, tests l.425–428, code SQLite/Execution | PARTIELLEMENT CONFORME : contrôle sous verrou et compensation corrigés ; le cas où l'édition gagne la course autorise à tort un démarrage périmé (R3-03). |
| R2-04 — Contexte de lancement | Lot 5 l.295–332, gate l.215, F05 l.429 | CLOS AU NIVEAU DIRECTEUR. P5-A est un préalable obligatoire ; détail à revoir au lot 5. |
| R2-05 — Franchissements multiples / changement de nature | Lot 5 l.333–338, C15 l.402, A-P2 l.411, gate l.215 | CLOS AU NIVEAU DIRECTEUR. P5-B et Q5-3 correctement isolés. |
| R2-06 — Annotation échéance ferme | Registre D-669 A01 l.3666 | CLOS. Texte original conservé et annotation datée du 11/12. |

F03/T4 et les autres constats clos lors de R2 ne sont pas rouverts. Le plan conserve les barrières par lot (l.72, 208–218) et les protections précédemment approuvées. Le contrôle de migrations T4 doit être refait avant codage et fusion, sans présumer un numéro de migration ni certifier les branches non accessibles.

## 3. R2-01 — vérification arithmétique et calendrier composé

La solution de marche chronologique accumulant les consommations des jours réellement applicables, et non le recalcul d'une version depuis S comme si elle avait toujours existé, répond à la demande R2. La colonne anchor_date est présente. Les cinq exemples chiffrés sont exacts :

| Test planifié | Résultat indépendant | Verdict |
|---|---|---|
| R2-01a | Repos J9–J10 ; 10 jours actifs ; fin J12 | Conforme |
| R2-01b | Repos historiques J4–J5 ; aucun nouveau repos ; 10 jours actifs ; fin J12 | Conforme |
| R2-01c | Repos historiques J4–J5, nouveau repos J10 ; 10 jours actifs ; fin J13 | Conforme |
| R2-01d | Repos J9–J10, J14–J15, J19–J20, J24–J25 ; A finit J12, B commence J13 ; 20 jours actifs ; fin J28 | Conforme |
| R2-01e | Repos J6–J7, J13–J14, J20–J21, J27–J28 ; transition A/B J11 ; fin J30 | Conforme pour le calcul daté ; la dernière phase couvre la durée restante conformément à D-633 |
| R2-01f | Scénario de propriété et dates d'effet, sans résultat numérique unique | Test prévu, pas un calcul exécuté ; compléter selon R3-01 |

Le report Q3-1 (ancrage des versions futures si le début est modifié après démarrage) est acceptable au niveau directeur : aucun programme avec repos ou phases n'est exposé à l'utilisateur au lot 1 (l.210), anchor_date permet la conservation des anciens ancrages, et le lot 3 est soumis à une barrière explicite (l.213). Au lot 1, préserver le comportement livré des modifications de dates d'un programme sans repos ni phases ; ne pas coder par défaut une réponse à Q3-1. Le test d'ancrage avant démarrage est couvert. La combinaison après démarrage avec repos/phases devra être fermée avant leur exposition, si nécessaire par arbitrage ciblé.

### R3-01 — finir de distinguer attribution temporelle, transition et date d'effet

**Source :** T1 l.91–119 et R2-01f l.419 ; Calendrier §3 l.45–50, §4 M1–M8 l.56–63 ; D-630, D-633, D-668, D-670/P3/P4/P7/P8. Correction de la demande R2-01, pas nouveau chantier.

Le texte T1 l.114 dit : « La phase suivante commence le jour suivant, après le repos éventuel ». Cette formulation ne distingue pas les deux modes. En intégré, le repos à une frontière appartient à la phase suivante et consomme sa durée (Calendrier §3 l.45–46) ; en inséré, un repos à la frontière reste entre les phases, sans bande. D-630 et D-668 régissent le franchissement vers la prochaine phase d'exécution. Il faut distinguer sans équivoque la date de la bande/attribution calendaire, les jours consommés et la date d'application du passage de palier. Le repos seul n'est pas une transition de palier.

Exemple de contrôle intégré : 10 jours, deux phases de 5 jours, repos de 2 jours tous les 7 jours (J6–J7). A couvre J1–J5 ; B couvre J6–J10, y compris J6–J7 ; ses premiers jours actifs sont J8–J10. E reste J10. Une règle de début de bande à J8 rendrait B trop courte ou décalerait E. Le test C08 doit rendre observable la distinction intégré/inséré ; aucune décision nouvelle sur le franchissement n'est demandée.

La durée d'une phase en l.114 est résumée par « périodes × longueur » : préciser qu'elle intègre aussi les fractions/ajustements validés P3/P4, l'extension finale et la date effective M7 ; ne pas imposer une stricte multiplication si elle contredit ces règles. L'invariant de somme l.119 s'applique si le programme possède des phases, dans l'unité appropriée (jours actifs en inséré, calendaires en intégré), sans attribuer fictivement le repos entre phases. La table de dates l.96–104 omet M4/M5 : rendre explicite l'application de M4 et l'interdiction M5 ; préserver leurs préconditions et l'historique, sans appliquer P8 à une suppression de phase future.

**Fermeture :** rectifier ces formulations dans T1 et compléter C08/R2-01f. Maintenir les exemples R2-01a–e, déjà conformes. Ne pas redéfinir les mutations M1–M8 ni rouvrir l'ancrage Q3-1. Si une conséquence observable de l'invariant de protection (p. ex. M1 sur un programme commencé jusque-là sans phase, ou M8 autorisé faute d'occurrence passée/commencée) n'est pas déterminée, ne pas introduire silencieusement une interdiction supplémentaire au domaine ; la traiter au plan détaillé avant d'exposer le cas. La distinction instant de validation/date d'effet technique/date d'effet observable est acceptée ; la protection doit porter sur le préfixe antérieur au changement, sans décaler une opération validée qui prend effet à l'enregistrement.

## 4. R2-02 — exceptions de repos et consolidation normative

Les annotations datées du 11/12 ont effectivement été vérifiées par comparaison avec R2. Registre D-630 l.3559, D-633 l.3612, D-669 A04 l.3675, D-672 l.3759/3762 ; ch10 l.2846/2852 ; CE-PROG-02-C l.6523 ; Calendrier l.80. Les formulations d'origine sont conservées et qualifiées. La contradiction de R2 concernant « aucun rappel » a disparu du plan.

- T2 l.145–147 : éligibilité au rappel, et non création inconditionnelle. Le réglage, les permissions et la date restent applicables.
- Lot 4 et D-672 : une exception conserve sa marque et ses compteurs selon son état ; une séance non complétée ne devient pas réalisée. Une semaine en repos avec exception affiche les séances prévues/réalisées selon D-672. Le jour garde sa nature de repos. Ce sont des conséquences de AR-2/3 et D-672, pas de nouveaux arbitrages.
- Q5-1 est légitime et correctement isolée : AR-2/3 « comptée » ne distingue pas le comptage du Plan du compteur de progression ; A04 interdit la progression du compteur de séances pendant les repos. Aucune raison de bloquer le lot 1 par cette question ; la résoudre avant le plan du lot 5. Aucun effet implicite sur le temps de palier ni les transitions.
- Rang : le filtre intervient après incrémentation et résolution de la récurrence ; convention de occurrences.ts l.32–35, l.232–239, contrôlée dans R2 au même SHA. Les créneaux ajoutés restent hors rotation selon l.147–153 et l.247–251. Conforme.
- Les traces de suppression gardent leur statut d'affichage seul et ne deviennent ni prévues ni réalisées ; T2 l.141 et D-672. Les rappels et compteurs ne doivent jamais traiter une trace comme séance active.

### R3-02 — portée exacte du retour manuel au jour d'origine

**Source :** plan T2 l.137–143, test R2-02a l.421 ; AR-2, AR-3 ; D-536 ; PlanningService.ts l.272–297 à a8f26feb.

Le critère date enregistrée différente de la date d'origine est techniquement approprié pour reconnaître un déplacement de jour, par opposition à une modification d'heure seule. Le code confirme : l.282, moved = added || change.date !== originDate || change.time !== routine.time ; l.286–287, date et heure sont donc toutes deux enregistrées même pour un changement d'heure seul ; l.295, l'override vide est supprimé. Ne pas utiliser manual.dateTime indistinctement. Ce point technique est accepté.

En revanche, la phrase « Une séance ramenée à la main sur son propre jour d'origine n'est pas déplacée » assortie de l'attendu « filtrée » est une conséquence métier observable. AR-2 autorise une séance déplacée à la main sur un repos, mais ne traite pas explicitement un retour volontaire vers le jour d'origine devenu repos. L'ancien code a été conçu sans repos ; sa normalisation ne suffit pas à démontrer que l'utilisateur veut faire disparaître une séance qu'il vient de placer volontairement.

Il faut distinguer :
- annulation réelle du déplacement, rétablissement de la récurrence ordinaire : le filtre ordinaire est cohérent ;
- action explicite qui vise à conserver/placer une séance sur ce jour de repos : le traitement doit respecter l'intention permise par AR-2, et ne peut pas être classé comme pure décision technique sans vérification.

**Fermeture :** garder le critère de reconnaissance, préciser la sémantique du retour selon les contrôles existants. Si une action équivoque n'est pas départagée par les sources, isoler uniquement ce cas au plan détaillé du lot 1 avant de figer le comportement du filtre ; proposer au besoin à Hermann « rétablir = revenir à la récurrence ordinaire » ou « placement explicite sur un repos = exception conservée, même au jour d'origine ». Préférer le maintien de la convention existante pour une véritable annulation du déplacement ; ne pas introduire de nouveau champ/contrôle si le cas est résolu par les actions existantes. Ne pas rouvrir AR-2/3, le déplacement de jour différent, le changement d'heure seul ou le comptage D-672. Le test doit distinguer retour volontaire et annulation de déplacement si ces actions sont distinctes.

## 5. R2-03 — atomicité et ordonnancement d'un lancement

La prise du verrou d'écriture AVANT la relecture décisive dans la même transaction, sur la connexion utilisée pour les écritures, ferme la course côté édition. ExpoDatabase.ts l.39–71 confirme une connexion distincte pour une base fichier, pragmas avant BEGIN, transaction différée. Le choix technique entre une première écriture et une transaction immédiate est à faire au plan du lot 1, sans modifier globalement le comportement des transactions du catalogue. Ne pas imbriquer BEGIN IMMEDIATE dans un BEGIN existant. L'attente ou SQLITE_BUSY et la stratégie de reprise doivent être vérifiées sur les connexions réelles au plan du lot 1 ; leur report est acceptable à ce stade. Une base de test à connexion unique ne démontre pas à elle seule ce comportement sur l'appareil.

La compensation est désormais correctement distinguée du brouillon sans écriture (T3 l.175–181, R2-03c). Un fait annoncé comme hypothèse est directement confirmé : PlanningService.deleteRoutine l.699–717 passe par written ; written l.181–184 appelle refreshReminders, qui appelle reminders.refresh et journalise ses échecs (l.156–163). Il n'est donc pas nécessaire d'ajouter un second rafraîchissement par principe. Le test de compensation reste exigé : après suppression/détachement du programme provisoire, pas de rappel orphelin et historique préservé.

### R3-03 — le lancement doit aussi respecter l'état après le commit

**Bloquant pour la fermeture de R2-03.**

**Sources :** plan T3 l.156–172, matrice R2-03a l.426 ; D-536, D-630/AR-2/3 ; D-635 au lot 2 ; code à la baseline : ExecutionScreen.tsx l.478–490, ExecutionService.ts l.212–258, SqliteExecutionRepository.ts l.89–131.

Le plan protège le démarrage déjà validé avant la prise du verrou. Il introduit cependant l'attendu suivant en l.172 : « Validé après, le démarrage enregistre l'occurrence comme commencée : elle est rendue par la priorité 1 de T2 (D-536), même si l'édition l'avait retirée. »

Cette dernière proposition n'est pas autorisée par D-536. La protection des occurrences commencées protège un fait acquis au moment de la modification ; elle n'autorise pas de ressusciter une occurrence ordinaire retirée par une édition déjà validée. AR-2/3 protègent les placements manuels, pas un lancement fondé sur un contexte périmé.

Cas de concurrence à prévoir : une préparation ou une demande de lancement vise un créneau ordinaire futur ; l'édition du programme rend ce créneau non admissible (repos ou autre retrait valide) avant que le lancement soit persisté. Si la demande est stale et gagne ensuite le verrou, la première séance pourrait être créée et attachée à un créneau qui n'est plus disponible. Le plan doit garantir la cohérence de l'ordre des commits, indépendamment de la faisabilité UX de cette concurrence dans le lot 1. Pour P8, une occurrence déjà admissible aujourd'hui ne devient pas repos aujourd'hui ; ne pas inventer un test qui modifie rétroactivement la journée en cours.

Preuve dans le code : prepare ne persiste rien ; start accepte le lien, crée l'exécution ; la transaction du dépôt insère executions puis occurrence_executions et calcule program_id, mais ne revalide pas à elle seule l'admissibilité de l'occurrence. Un verrou sur l'édition empêche une écriture concurrente pendant cette édition, pas une écriture obsolète juste après.

**Correction ciblée :** remplacer l'attendu l.172/l.426 par une garantie symétrique :

1. Lancement effectivement engagé/validé avant l'édition : il est détecté et protégé ; nouvelle projection/confirmation si nécessaire.
2. Édition validée avant le lancement : le contexte est revalidé avant qu'une nouvelle exécution soit persistée ; aucun lien vers un créneau désormais retiré ne doit être créé par une demande périmée. Si le créneau est encore admissible, le comportement existant est préservé ; sinon, appliquer le traitement existant approprié ou refuser/reprendre la demande, sans inventer un rattachement libre ou une autre occurrence.

Le plan détaillé du lot 1 doit choisir le mécanisme de synchronisation minimal et le point de contrôle qui garantit ces deux ordres. Aucun calcul de palier ni modification du moteur générique d'exécution ; la préparation des prescriptions P5-A reste exclusivement au lot 5. Si un raccordement spécifique ne devient nécessaire qu'à l'exposition des nouvelles mutations (lots 2/3), le tracer comme précondition explicite de ce lot et démontrer la sécurité du comportement intermédiaire du lot 1. Ne pas différer la garantie de non-résurrection jusqu'au lot 5.

Enfin, l'empreinte doit correspondre aux faits effectivement lus pour la projection, avant le dialogue, et couvrir les dépendances qui peuvent changer le résultat (non seulement bornes, mais récurrence/composition, exclusions, liste des routines concernées et versions pertinentes selon le périmètre de l'opération). Ne pas capturer une empreinte neuve après la confirmation d'une projection ancienne. Ce n'est pas une demande de schéma nouveau : c'est la condition de validité de la relecture atomique déjà prévue.

**Fermeture :** modifier T3 et R2-03a ; distinguer lancement valide avant et après le commit, demande devenue inadmissible, et contrôle de dépendances changées pendant confirmation. Conserver rollback, compensation et rappels hors transaction. Les tests de concurrence doivent réellement exercer l'ordonnancement, pas seulement la présence d'un verrou.

## 6. R2-04 et R2-05 — préalables du lot 5 acceptés

### R2-04 / P5-A

Le plan l.295–332 distingue désormais les chemins nécessaires : lancement réellement libre, rattachement automatique, rappel, parcours, rattrapage, reprise et revalidation entre aperçu et départ. Les tests et les gates l.215/429 sont présents. C'est suffisant au niveau directeur ; ne pas implémenter au lot 1 l'application du palier.

**Rattrapage (Q5-2) :** réconciliation §2.3 relue directement à ce candidat : « Le palier s'applique au lancement d'une séance » et « Les valeurs du palier actif remplacent celles de la référence ». §2.4 protège les occurrences commencées et dit que la modification du palier actif ne s'applique qu'aux occurrences non commencées. La lecture correcte, pour une occurrence passée encore rattrapable et NON commencée, est donc le palier actif au moment du lancement, pas le palier de la date initialement planifiée. Ne pas interpréter ce constat comme une permission de recalculer la prescription d'un parcours commencé. Pour celui-ci, conserver le contexte applicable aux séances restantes (P5-A). Q5-2 reste conditionnelle uniquement si une contradiction normative effective est découverte au plan détaillé, pas un arbitrage systématique à resoumettre à Hermann.

### R2-05 / P5-B

La consolidation préalable des événements de l'ancienne nature et l'interdiction d'un passage daté avant le changement sont cohérentes avec A-P2 et la protection du passé. Le seuil éventuellement satisfait sous la nouvelle nature ne réécrit pas les événements antérieurs. Le plan prévoit correctement la vérification de la date d'application au lot 5. Q5-3 est légitimement isolée : A04 exclut un saut silencieux de prescription mais ne tranche pas le détail de plusieurs échéances durant un repos ; aucun défaut inventé. Q5-1 reste également à trancher avant ce lot. Les scénarios C15/A-P2/P5-B sont suffisamment traçables au niveau directeur. Aucun scheduler de fond ni changement de découpage.

## 7. Suite strictement ciblée et barrières

1. Modifier seulement R3-01, R3-02 et R3-03 dans le plan, et les passages normatifs réellement dépendants si nécessaire. Pour R3-02, la reconnaissance technique est validée ; seule l'intention de retour au jour d'origine est à qualifier avant de figer ce cas. Ne pas solliciter un arbitrage s'il est déjà résolu par les sources et contrôles existants.
2. Les preuves de R2-04/05/06 sont acceptées ; ne pas les rouvrir. R2-04 et R2-05 restent des gates P5-A/P5-B avant le lot 5, pas des travaux autorisés maintenant.
3. Compléter uniquement les scénarios nécessaires dans T1–T3 et la matrice. Conserver les cinq exemples vérifiés, les décisions et les autres protections. Consigner que le rafraîchissement par written a été vérifié directement.
4. Fournir un delta court et le nouveau HEAD. Arrêt PLAN_READY_FOR_REVIEW. Aucun travail applicatif pendant cette correction.
5. Le plan l.526 précise que les Issues sont proposées mais non créées. Ne pas inventer un numéro d'Issue ou de tranche ni autoriser une écriture sans désignation réelle du contexte. Après fermeture du plan directeur, présenter le lot 1 avec Issue/tranche Txx-Sxx, mode LOCAL/CLOUD, écrivain unique, baseline réellement disponible, plan de lot et T4 actualisé. Aucune autorisation pour les lots suivants.

**Limites :** la revue porte seulement sur les six constats R2 et leur delta. Le code de la baseline est relu sur les points indiqués, pas audité en totalité. Aucun test applicatif ni contrôle Figma nouveau ; les calculs des exemples sont arithmétiques. Les empreintes de migrations contrôlées en R2 ne sont pas réinventoriées dans R3. La seule écriture du réviseur est la publication du présent rapport sur une branche de preuve distincte issue du candidat ; ni plan, ni norme, ni code, ni Figma modifié, aucune PR ouverte ni commentaire publié sur #475. Les corrections demandées ne valent pas arbitrages produit.

**[ChatGPT] PLAN_CHANGES_REQUESTED — PR #475 — f51f0cde9c73fe25c43dd6efb3e06396096873a0.** Les trois points ciblés ci-dessus doivent être intégrés au plan ; aucune remise en cause des décisions validées. Aucun lot autorisé à implémenter.
