# [ChatGPT] PLAN_APPROVED — plan directeur Programmes / Phases / Repos / Paliers — contre-vérification R4

**Date :** 11/12/2026 — protocole KODJO V1.3.  
**Verdict : PLAN_APPROVED du plan directeur exclusivement**, candidat `ee597b0c3273529a927f18de956357eb73f7328d`, PR #475.

Les trois constats R3 sont clos au niveau directeur. L'intégration des décisions D-673 et D-674 et des arbitrages complémentaires est suffisante pour passer à la préparation du plan détaillé du lot 1. Les points techniques et les conflits de bornage explicitement identifiés ci-dessous constituent des préalables à l'approbation du lot concerné, et non une autorisation de les résoudre par invention pendant le codage. **Aucun lot n'est autorisé en implémentation par ce verdict.** Aucun changement de code, migration, fusion, modification Figma, ouverture d'Issue ou de PR par le réviseur.

## 1. Référentiel effectivement contrôlé

- Dépôt : MyUncried/Application-Routine.
- [PR #475](https://github.com/MyUncried/Application-Routine/pull/475) : ouverte, non fusionnée ; HEAD confirmé directement.
- Branche : plan/programmes-paliers-20261210-v2.
- Candidat : `ee597b0c3273529a927f18de956357eb73f7328d`.
- Baseline : main@`a8f26feb5e06899daf72fdf7cc95ed5a748353a3`, confirmée inchangée.
- [Delta depuis R3](https://github.com/MyUncried/Application-Routine/compare/f51f0cde9c73fe25c43dd6efb3e06396096873a0...ee597b0c3273529a927f18de956357eb73f7328d) : 4 commits d'avance, 0 de retard, 4 fichiers modifiés (plan, registre, calendrier, réconciliation des paliers). Aucun fichier applicatif.
- [Plan révisé](https://github.com/MyUncried/Application-Routine/blob/ee597b0c3273529a927f18de956357eb73f7328d/.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2.md), 668 lignes de contenu et une ligne terminale vide.
- [Revue R3](https://github.com/MyUncried/Application-Routine/blob/70fe956b9f539862a90da06073192583fcab1aca/.github/orchestration/reports/2026-12-11_PROGRAMME-PALIERS-PLAN-V2-REVUE-R3.md), critères de fermeture R3-01–03 relus.
- Registre de la branche documentaire distincte : D-673 au commit [c962b9d9](https://github.com/MyUncried/Application-Routine/commit/c962b9d9) (première version 4f3280d7, existence contrôlée) ; D-673 et D-674 relus au commit [997b1eb7](https://github.com/MyUncried/Application-Routine/blob/997b1eb7/docs/Specifications-fonctionnelles/07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md#L3771-L3796). La branche documentaire n'est pas fusionnée dans le plan, conformément à la décision de Hermann.
- Registre, Calendrier et Réconciliation de la branche du plan : comparaison directe des lignes ajoutées et remplacées depuis R3. Les sources D-668, D-669 et D-671 sont confrontées aux arbitrages de cette révision. Les citations de Hermann sont celles consignées dans le plan et le registre, et confirmées dans la demande de contre-revue ; je n'ai pas accès aux transcriptions originales de la session Claude Code.
- Figma : [PROG 13c — 14409:25937](https://www.figma.com/design/G6RY5Ebhgwb4AHIOYDwwvg?node-id=14409-25937), capture directe en lecture seule. Pas de nouvelle revue de tous les anciens écrans.
- Migrations : inventaire ciblé des répertoires Git des branches citées, comparaison des SHA de blobs et lecture de DATABASE_VERSION de main.
- Aucun test applicatif exécuté. Les exemples ci-dessous sont des contrôles de cohérence et calculs arithmétiques, pas des résultats de recette.

La revue reste limitée au delta R3 et aux décisions nouvelles expressément soumises. R2-04 à R2-06 restent clos ; P5-A et P5-B restent les gates du lot 5. Les constats F01–F13 et R2 ne sont pas repris.

## 2. Fermeture des constats R3

| Constat | Preuves au candidat | Verdict |
|---|---|---|
| R3-01 — attribution, consommation, dates d'effet | T1 l.123–158, C08 l.449, R2-01f l.475 | CLOS. La bande de phase, les jours consommés et le passage de palier sont distingués ; fractions P3/P4 et M7 intégrées, M4/M5 explicites. |
| R3-02 — retour sur le jour d'origine | T2 l.172–193, Q1-1 l.568–572, R2-02a l.477, D-630 l.3558 ; D-674 B2 | CLOS. Q1-1 B est validée puis généralisée par D-674 : toute modification manuelle de date ou d'heure est protégée, y compris le retour aux valeurs de la routine. |
| R3-03 — cohérence du lancement concurrent | T3 l.203–228, R2-03a l.487, compensation l.231–237 | CLOS au niveau directeur. Empreinte de la projection prise avant dialogue, relecture sous verrou, contrôle symétrique du lancement sous verrou, aucune résurrection ni rattachement improvisé. |

### R3-01

Le contrôle de frontière est exact : pour deux phases de 5 jours et un repos J6–J7 (2 jours tous les 7 jours), en intégré A = J1–J5 et B = J6–J10, E = J10 ; en inséré A = J1–J5 et B = J8–J12, le repos reste hors phase et E = J12. T1 fournit début de bande et premier jour actif, sans anticiper le passage de palier du lot 5. La durée inclut les fractions et la fin effective M7 ; les invariants sont distincts par mode. Les exemples R2-01a–e restent inchangés.

M1/M2 après démarrage et M8 sans occurrence passée ni commencée ne font plus l'objet d'un refus ajouté au domaine. Les cas non déterminés sont réservés au plan du lot 3 avant exposition. Cela respecte la fermeture demandée. M4 retourne à Sans phase pour les jours futurs tout en conservant l'historique ; M5 reste interdit. Ce n'est pas une nouvelle règle de produit.

### R3-02

La reconnaissance technique du déplacement de date examinée en R3 n'est plus la règle finale. D-674 B2 inclut également l'heure. La marque de placement manuel doit survivre à la normalisation actuelle de l'override lorsqu'un utilisateur revient à la date et à l'heure de la routine (PlanningService.ts, l.282–297, déjà contrôlé à la même baseline en R3). Le plan l.187–192 identifie ce besoin et le reporte au choix technique du lot 1, plutôt que d'introduire une décision produit. Q1-1 B est correctement conservée ; sa restriction historique au seul jour déjà en repos est supersédée par la décision ultérieure D-674.

### R3-03

T3 l.206–211 couvre les faits lus lors de la projection, avant la confirmation : programme, versions, routines concernées, récurrence, composition, horaires, exclusions, exceptions et occurrences commencées. L'ordre des transactions est garanti au niveau du plan, non encore démontré en code :

- lancement validé en premier : l'empreinte change ; nouvelle projection/confirmation ;
- édition validée en premier : le lancement revalide l'occurrence sous verrou avant la persistance ; si elle a été retirée, aucune exécution ni lien n'est créé ;
- lancement pendant la transaction : attente ou SQLITE_BUSY, reprise sous contrôle.

Le point de contrôle dans SqliteExecutionRepository.create est une proposition, conforme à l'objectif de R3. Le mécanisme minimal, la reprise, le test sur connexions distinctes et l'absence de mutation du moteur générique doivent être validés au plan du lot 1. Après D-674, vérifier également une occurrence encore existante sous la même identité mais décalée : le contexte courant (date, statut, séance/rang) doit être contrôlé, pas seulement la présence de la clé. Préserver les possibilités de rattrapage existantes. Ne pas anticiper P5-A ni inventer un autre rattachement. Cette précision relève directement de la revalidation et n'exige pas de réviser le directeur.

La distinction annulation ordinaire / compensation et le rafraîchissement existant via PlanningService.written sont correctement maintenus. Les preuves de R3 sur la baseline inchangée restent applicables.

## 3. D-674 — conformité du nouveau contrat de projection

### 3.1. Règle normative et T1/T2

Source : registre à 997b1eb7, D-674 l.3784–3796 ; précisions de Hermann consignées au plan l.38–40 ; T1 l.141, T2 l.168–198.

| Situation | Règle cible |
|---|---|
| Occurrence générée, repos intégré | Retirer de la projection les occurrences ordinaires qui tombent sur un repos ; ne pas effacer de données ; elles peuvent revenir si le repos disparaît. |
| Occurrence générée, repos inséré | Décaler la suite de la répétition de la durée cumulée des repos ; préserver le nombre et l'ordre des créneaux concernés, aucune séance générée perdue du seul fait du repos. |
| Séance modifiée à la main (date ou heure) | Conserver la date effective, même si ce jour est un repos, y compris après un changement global de routine ou de repos. |
| Séance créée à la main | Même protection : créneau ajouté au Plan ou première séance créée via « + Planifier une séance », puis répétition ordinaire pour les suivantes. |
| Occurrence commencée / passée protégée | Préserver le contexte historique ; aucun déplacement rétroactif. |
| Rappels et compteurs | Règles existantes de rappel, marques et comptage D-672 ; créneau complété sur repos éligible au compteur « Après N » (A09/A-P1, D-674). |

Le plan distingue maintenant clairement ces cas. L'ordre T2 est cohérent : protection des commencées, placement manuel, génération selon le mode, traitement des traces. Une trace reste une trace d'affichage, hors compteurs et rappels ; elle ne doit pas devenir une occurrence exécutable par le jeu des priorités. Le filtre/décalage reste unique dans collectOccurrences ; aucun traitement concurrent dans chaque vue.

T1 conserve les jours historiques et le cumul d'activité ; T2 utilise la même projection versionnée. La règle P8 (effet à partir de demain) est préservée. Le décalage d'une occurrence générée ne change pas la prescription du passé ni son rang de rotation. En calendaire, un repos inséré multiple de 7 préserve le jour de semaine ; en glissant, un repos non multiple de 7 peut changer ce jour (explicitement accepté par Hermann).

**Le report du détail de la correspondance entre dates nominales et dates effectives au plan du lot 1 est acceptable** : le contrat métier et les invariants sont identifiés, le choix d'identité ne doit pas être figé prématurément. Il ne faut toutefois pas confondre une projection de dates actives et un simple ajout de la durée totale des repos à la date nominale, notamment lors d'ajouts successifs ou d'une routine qui commence après un repos.

### 3.2. Vérification des scénarios D674-a à e

Les lignes 478–482 du plan donnent des propriétés et des résultats attendus, pas des tests exécutés ni une liste complète de dates chiffrées. Elles sont cohérentes avec D-674.

| Scénario | Verdict / contrôle indépendant |
|---|---|
| D674-a, intégré | CONFORME : les créneaux sur repos sont retirés, les suivants gardent leur calendrier/rang ; retrait du repos restitue les créneaux ordinaires non exclus par ailleurs. |
| D674-b, inséré | CONFORME : décalage cumulatif, même ordre, pas de séance ordinaire sur repos, pas de perte due au repos, reprise des projections à partir de demain. |
| D674-c, modification manuelle | CONFORME : date OU heure, marque persistante, y compris retour aux valeurs d'origine puis ajout de repos. |
| D674-d, création manuelle | CONFORME : première séance choisie conservée ; suivantes traitées selon A. Distinguer les entrées réellement manuelles de la première occurrence calculée d'une routine ordinaire. |
| D674-e, modification globale | CONFORME : préserver le placement manuel ; recalculer la partie générée selon le mode. |

Exemple arithmétique supplémentaire pour le plan du lot 1 (pas une nouvelle règle) : programme de 10 jours prescrits, une séance tous les 2 jours à partir de J1, repos de 2 jours tous les 5 jours. On suppose que le créneau de J1 a été créé/généré normalement sur un jour actif, aucune exception ultérieure ni borne propre plus courte.

- Sans repos : J1, J3, J5, J7, J9, fin J10.
- Intégré : repos J4–J5 et J9–J10 ; créneaux générés J1, J3, J7. Les rangs 1, 2 et 4 sont conservés ; fin J10.
- Inséré : jours actifs successifs J1, J2, J3, J6, J7, J8, J11, J12, J13, J16 ; 10 jours actifs, fin J16. Les cinq créneaux générés deviennent J1, J3, J7, J11, J13. Rangs 1 à 5. Aucune séance perdue.
- Une séance explicitement posée à la main sur J4 est rendue à J4 selon B2/B3, sans changer le classement de J4 comme repos.

Compléter au plan détaillé le cas d'une routine débutant après un repos déjà consommé, d'un déplacement manuel de l'une des cinq occurrences (pas de duplication de son identité), d'une suppression et d'un repos futur modifié à plusieurs reprises. Le même invariant de nombre/ordre s'apprécie pour les occurrences générées qui ne sont pas retirées volontairement, pas pour un allongement/raccourcissement indépendant de la routine.

## 4. Points à fermer avant l'approbation du lot 1, non au niveau directeur

Le plan l.51, 176, 187–189, 266 et 615 prévoit ces approfondissements et exige une revue distincte. Ils sont recevables au niveau directeur. Aucun d'eux ne peut être considéré comme un mécanisme déjà validé pour le codage.

| ID de suivi du lot 1 | Exigence de fermeture |
|---|---|
| L1-P1 — Identité et projection | Fixer la correspondance stable entre occurrence logique et date effective. Tests : exceptions, suppression/exclusion, traces, rotation, liens d'exécution, rappel, rattrapage, routine démarrant après un repos, modification/suppression successive d'un repos, relecture après redémarrage. Ne jamais identifier une nouvelle occurrence uniquement par la date décalée si cela perd les liens ; pas de doublon après décalage. Préserver les jours et occurrences protégés. |
| L1-P2 — Marques B2/B3 | Définir les données, leur initialisation et leur portée : date/heure modifiée, retour aux valeurs nominales, créneau ajouté, première séance du flux « + Planifier une séance » même sur jour actif qui devient repos ensuite. Inventorier les chemins de création réellement concernés par B3. Ne pas déduire une intention manuelle de la seule présence d'une date/heure enregistrée lors du figement d'une occurrence commencée. Aucune réécriture rétroactive de l'historique. |
| L1-P3 — Bornage des créneaux décalés | D-674 exige le décalage sans perte due au repos, D-635 impose des bornes liées/propres. La fin propre ne peut pas être déplacée silencieusement et une occurrence ne peut pas sortir des bornes autorisées. Le plan du lot 1 doit confronter les sources pour les créneaux décalés au-delà d'une borne propre, isoler le seul cas non déterminé si nécessaire, définir l'interface et les tests avec le lot 2, sans anticiper le dialogue/implémentation de bornage du lot 2. |
| L1-P4 — Fin fixe D-673 | Enregistrer le sens de la fin fixe : lors d'une modification manuelle de Début ou Fin, la durée se recalcule ; Début ne change jamais automatiquement ; Pendant non modifiable directement. Les mutations qui déplaceraient automatiquement une fin ferme restent soumises à D-669 A01 et D-670 (options indisponibles avec raison). Ne pas appliquer l'invariant E = jour du L-ième jour actif comme si L était immuable lorsque D-673 impose qu'elle soit la variable. Cas d'insertion de repos incompatible avec la fin fixe et le maintien des séances : ne pas masquer la contradiction par perte silencieuse de séances, extension automatique ou changement automatique de début. Si les décisions ne suffisent pas pour un cas précis, le signaler avant implémentation. |
| L1-P5 — Recalage Q3-1 | Conserver les anciens ancrages pour les jours protégés et recalculer tout l'avenir sur le nouveau début. Définir avec D-673 la consommation restante et la phase courante lors du raccord. Le test doit couvrir un changement de début après démarrage (exemple daté, fin fixe/non fixe), un écart irrégulier entre repos accepté, aucun changement des occurrences historiques, aucun passage rétroactif. Ne pas réintroduire l'ancienne option de garder le rythme de l'ancien début. |
| L1-P6 — Transaction / lancement | Mécanisme exact du verrou, empreinte, revalidation après édition, occurrence décalée mais encore existante, rollback, SQLITE_BUSY et reprise ; compensation et rappels. Tests de concurrence sur connexions distinctes, pas seulement une base en mémoire à connexion unique. Aucun code de paliers/Distance anticipé. |

Ces points détaillent des exigences déjà présentes ou directement nécessaires à leur preuve. Ils ne rouvrent pas les arbitrages. Aucun choix de nouvelle structure SQLite, de numéro de migration, de traitement implicite d'une borne propre ou de conflit de fin fixe n'est arrêté par cette revue. La branche de développement devra partir d'une baseline effectivement autorisée et contenir les sources normatives requises.

## 5. Arbitrages complémentaires et paliers

| Arbitrage | Évidence | Verdict |
|---|---|---|
| Q5-1 | D-674 l.3794, plan l.198/394/580 | CLOS. Un créneau complété manuellement placé sur un repos compte pour Après N. A09/A-P1 restent : un parcours ne compte que lorsque toutes les séances requises sont complétées. Pas de comptage d'un créneau partiel. |
| Q5-2 A | Réconciliation §2.3 l.56, plan l.359/375, §2.4 inchangé | CONFORME. Rattrapage d'une occurrence non commencée : palier actif au lancement. Parcours déjà commencé : prescription protégée. Ne pas utiliser l'ancien palier simplement parce que la date d'origine est passée. |
| Q5-3 A | Registre D-669 A04 l.3676, Calendrier §6 l.79, plan P5-B l.390 | CONFORME. Repos intégré du 1 au 7, échéances théoriques 2 et 5 : un seul passage à la reprise le 8 ; pour un palier suivant de 3 jours, prochaine échéance le 11 (hors nouveau repos). Les dates suivantes sont recalées ; fin du programme inchangée en intégré. |
| Q3-1 B | D-633 l.3599, Calendrier §5 l.69, T1 l.164 | CONFORME. Nouveau S pour tout l'avenir ; ancien S conservé pour le passé. L'irrégularité au raccord est admise. Voir test L1-P5, pas de réouverture de la décision. |

D-668 (une transition réelle = un palier, maintien du dernier), A-P2 (changement de nature, pas de passage rétroactif) et la protection §2.4 des occurrences commencées ne sont pas contredits par ces arbitrages. Q5-3 concerne la **nature durée** ; elle ne remplace ni la règle des transitions de phase, ni le compteur de créneaux complétés. P5-A et P5-B doivent être fermés par des preuves au plan du lot 5 ; le fait que les questions produit soient maintenant tranchées ne valide pas leur implémentation.

## 6. D-673 — contrôle visuel et mise en cohérence des textes avant les lots concernés

La source à c962b9d9/997b1eb7 (§ D-673 l.3773–3780) est précise : les blocs Début/Durée/Fin sont un résumé ; toucher l'un ouvre une carte unique sous le contexte, sélecteurs dépliables, interrupteur Date de fin fixe en dernier ; fermeture sans annuler le brouillon, aucun dialogue flottant. Fin fixe signalée par un cadenas bleu ; Pendant grisé/non éditable si fin fixe.

Capture directe du nœud 14409:25937 : carte unique Début/Pendant/Fin, calendrier déplié, interrupteur en dernier activé, cadenas bleu dans le résumé — structure conforme. **Réserve visuelle** : la valeur Pendant « 6 semaines » apparaît bleue dans cet état où l'interrupteur est activé, alors que D-673 prescrit une valeur grise/non modifiable. La capture ne prouve pas l'activation réelle d'un contrôle. La règle fonctionnelle reste D-673 ; faire qualifier/corriger cet état au lot 3, pas de redesign ni de modification Figma dans cette revue.

Le tableau des lots l.269 actualise la précondition A-E2, mais le plan l.309–310 et l.554 contient encore la prescription précédente des modales et du symbole, et le texte du lot 1 l.282 cite l'ancienne formulation de fin ferme. Ce ne sont pas des arbitrages encore ouverts. **D-673 prévaut explicitement sur ces passages.** Superséder leurs anciennes formulations dans le plan détaillé du lot concerné et lors de la consolidation documentaire autorisée. Le lot 3 ne doit en aucun cas implémenter les anciennes modales. L1-P4 couvre la règle de domaine. Le rendu exact n'est plus une attente de conception générale.

Le delta a été volontairement réalisé sans fusion des branches documentaires. Les formulations du registre du plan D-630 l.3557–3558 et Calendrier l.18 décrivent encore Q1-1 avant sa généralisation ; D-669 A04 l.3676 et Calendrier l.80 présentent encore Q5-1 comme non arbitrée. Elles sont supersédées par D-674 (les annotations du plan l.192/572/580 le précisent). La ligne R2-02c l.484 conserve le renvoi historique à Q5-1 : actualiser le test au plan du lot 5 avec la réponse D-674. Le Lot 4 l.321 doit inclure toutes les exceptions B2/B3 et les compteurs correspondants, pas seulement l'ancien périmètre AR-2/3. Le test D674-c/d en donne déjà la substance.

**Traitement :** ces reliquats sont des corrections déterministes de propagation, pas de nouvelles questions métier. Les deux sources plus récentes sont identifiées sans ambiguïté dans la révision 5 ; leur intégration documentaire et leur disponibilité sont des préconditions explicites avant le lot 1. Lors de cette intégration, conserver les textes d'origine avec annotation datée, et rechercher les anciennes prescriptions dans le registre, le calendrier, le chapitre 10, CE-PROG-02-C, DSF Programme, PRODUCT/INDEX et dépendants pertinents. Ne pas fusionner spontanément les branches. Ne pas présenter ces documents comme intégralement consolidés à ce stade. L'approbation du directeur ne couvre pas l'implémentation de ces formulations obsolètes.

## 7. Contexte du lot 1 et migrations

Le contexte l.603–617 est correctement présenté comme une proposition et non une autorisation. La recherche GitHub ciblée PROG-PPR n'a retourné aucune Issue ouverte correspondant à ce terme ; cela ne justifie pas d'inventer une Issue ni un identifiant Txx-Sxx. La vérification locale des worktrees et du verrou n'est pas accessible au réviseur distant.

### Inventaire indépendant ciblé T4

DATABASE_VERSION de main@a8f26feb = 45, répertoire main sans 046–049. Les quatre blobs ci-dessous sont identiques sur les six références accessibles nommées dans le plan (Formats, recette Agenda, deux diag, docs analyse soubresaut, spike E4).

| Migration | SHA confirmé |
|---|---|
| 046 | aafe34783703aac047cba8a7d907a10dac07f43a |
| 047 | ee5303e02f10f7a8ad0425f1b977485297c636da |
| 048 | a5443da2d01b2d2a652be9930662201bc32da214 |
| 049 | fa7ab3216ec3804ebcf3c748f563829230b32ef9 |

Les deux branches Claude citées portent la seule 046, identique. Le ref feat/distance-lot-1-socle-exercice-libre répond 404 « No commit found for the ref » ; il n'est pas accessible sur origin. T4 l.247 est l'inventaire historique du 10/12, corrigé par l'actualisation l.614. Ne pas déclarer une branche locale Distance contrôlée. Pas de vérification exhaustive de toutes les autres branches ni des worktrees locaux. L'ordre d'intégration et le numéro sont à fixer au codage avec Hermann si nécessaire ; réinventorier avant codage et fusion, rejouer la chaîne applicable depuis 45, aucune migration fusionnée réécrite.

### Ce qui manque avant toute autorisation du lot 1

1. Créer/désigner l'Issue réelle du lot 1 et le numéro de tranche Txx-Sxx selon l'orchestration. Aucun numéro attribué ici.
2. Confirmer la baseline Git réelle au moment de la préparation ; la base actuelle vérifiée est main@a8f26feb5e06899daf72fdf7cc95ed5a748353a3. Branche dédiée du lot, pas la branche de preuve ni la branche de plan.
3. Confirmer le **mode LOCAL proposé**, un seul écrivain (session Claude Code locale explicitement désignée), worktree dédié propre et verrou V1.3 acquis au moment de l'autorisation. Ne pas supposer que le worktree actuel est libre. Les tests de concurrence multi-connexions restent nécessaires.
4. Mettre à disposition sur la branche du lot les sources D-673 et D-674, réconcilier les annotations historiques et la documentation normative applicable, selon le mode d'intégration explicitement décidé par Hermann. Aucune fusion n'est autorisée par la présente revue.
5. Présenter le plan détaillé du lot 1 avec les critères de fermeture L1-P1 à L1-P6, les tests D674-a–e détaillés, les tests T1–T3, les migrations T4 et le delta code/doc autorisé. Obtenir un PLAN_APPROVED distinct de cette tranche avant toute écriture applicative.

Le découpage lot 1 → 2 → 3 → 4, lot 2b coordonné et lot 5 → 6 reste celui du directeur. Aucun lot suivant n'est autorisé. Le report des détails au bon lot n'est pas une permission d'anticiper le lot 6.

## 8. Verdict final et limites

**[ChatGPT] PLAN_APPROVED — PLAN DIRECTEUR UNIQUEMENT — PR #475 — candidat `ee597b0c3273529a927f18de956357eb73f7328d`.**

R3-01, R3-02 et R3-03 clos au niveau directeur. D-673/D-674 et Q5-2/Q5-3/Q3-1 acceptés dans le périmètre de la préparation des lots. Les obligations L1-P1–P6 et les corrections déterministes de propagation sont à traiter lors de la préparation des plans détaillés, sans nouveau cycle de revue générale du directeur ni réouverture des décisions acquises. Ne pas mettre en oeuvre le lot 1 avant son autorisation distincte.

Limites : pas d'exécution de code applicatif, ni de migration, ni de recette sur appareil ; calculs et propriétés de test contrôlés, pas de résultat Jest revendiqué. Les références normatives D-673/D-674 existent sur les commits de la branche documentaire mais ne sont pas intégrées dans la branche du plan. Figma contrôlé uniquement par capture de PROG 13c, réserve de couleur de Pendant ; pas de vérification interactive. Inventaire de migrations ciblé, pas de certification des branches locales. Les citations de Hermann sont vérifiées dans les sources consignées, pas contre une transcription indépendante de Claude Code. Les constats non bloquants au niveau directeur restent obligatoires aux gates indiquées.

La seule écriture effectuée par le réviseur est la publication du présent rapport sur une branche de preuve issue du candidat. Aucun plan, document normatif, code ou nœud Figma modifié, aucune Issue/PR ouverte, aucun commentaire ajouté à #475 et aucune fusion.
