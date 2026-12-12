# 2026-12-10 — PROGRAMME-PALIERS-PLAN-V2 — Plan de développement : programmes, phases, repos, paliers

## Mission

- **Identifiant** : PROGRAMME-PALIERS-PLAN-V2, révision 5 (intégration de D-674 et D-673, décisions de Hermann du 11/12/2026, hors constats de revue ; complétée par les arbitrages Q5-2, Q5-3 et Q3-1 du même jour) ; révision 4 (réponse à la contre-vérification `[ChatGPT] PLAN_CHANGES_REQUESTED — Contre-vérification R3`, constats R3-01 à R3-03) ; la révision 3 répondait aux constats R2-01 à R2-06, la révision 2 aux constats F01 à F13.
- **Objectif** : réviser le plan de développement, consolider dans les documents normatifs les arbitrages déjà rendus, puis s'arrêter en `PLAN_READY_FOR_REVIEW`. Aucun code avant `PLAN_APPROVED`.
- **Demandes** : Hermann, 10/12/2026 (« Tu peux passer au plan de développement ») ; revue ChatGPT du 10/12/2026, rapport `.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2-REVUE-INDEPENDANTE.md` (branche de preuve `docs/revue-plan-programmes-paliers-v2-20261210`, commit `bb47054f`, non fusionnée ici), sur le candidat `f25fbec6` ; contre-revue R2 du 10/12/2026, rapport `.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN-V2-REVUE-R2.md` (branche de preuve `docs/revue-plan-programmes-paliers-v2-r2-20261210`, commit `af9b4412`, non fusionnée ici), sur le candidat `547ef770` ; contre-vérification R3 du 11/12/2026, rapport `.github/orchestration/reports/2026-12-11_PROGRAMME-PALIERS-PLAN-V2-REVUE-R3.md` (branche de preuve `docs/revue-plan-programmes-paliers-v2-r3-20261211`, commit `70fe956b`, non fusionnée ici), sur le candidat `f51f0cde`.
- **Révision 3 (11/12/2026)** : seuls les six constats R2 sont traités ; les parties déclarées conformes par R2 ne sont modifiées que par dépendance directe. Aucun arbitrage rouvert.
- **Révision 4 (11/12/2026)** : seuls R3-01 à R3-03 sont traités, dans T1, T2, T3, la matrice, la table des lots (précondition du lot 1) et les ambiguïtés ; s'y ajoute le contexte d'autorisation du lot 1 demandé par R3 § 7. R2-04 à R2-06 ne sont pas rouverts ; les exemples R2-01a à R2-01e sont conservés.
- **Révision 5 (11/12/2026)** : intégration de D-674 (séances et jours de repos) et de D-673 (période, date de fin fixe), validée par Hermann le 11/12/2026 : « Le reste de ta proposition est validé : révision de T1 et T2, des tests et de Q5-1 ; précondition du lot 3 actualisée avec D-673 ; décalage en inséré à traiter dans le plan détaillé du lot 1 ; delta signalé à ChatGPT pour revue. Pas de fusion des branches de documentation. » Ce delta dépasse les constats R3 : il est soumis à revue. Complément du même jour : Q5-2, Q5-3 et Q3-1 arbitrées (voir Ambiguïtés).
- **Remplace** : le plan du 10/12 (`2026-12-10_PROGRAMME-PALIERS-PLAN.md`, branche `plan/programmes-phases-paliers-20261210`, commit `9dc0d1a4`), conservé sur sa branche.
- **Branche** : `plan/programmes-paliers-20261210-v2`, créée depuis `main` = `a8f26feb` ; `main` inchangé au moment de la révision (vérifié par `git fetch`).

## Référentiel

**Décisions** (registre, chapitre 07) : D-628 à D-635 et D-668 à D-672. En cas de conflit, la règle la plus récente l'emporte : D-633 sur D-628 à D-632, D-670 sur le décalage en bloc de D-633.

**Documents :**
- `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md` : placement des repos, phases, mutations M1 à M8, P1 à P9 validées, exemples E1 à E4 ;
- `docs/KODJO-Programme-bornage-routines-2026-12-10.md` : matrice B01 à B24, O1/O2/O3/O6 (validés par D-669 A11) ;
- `docs/KODJO-Paliers-reconciliation-2026-12-10.md` : règles retenues des paliers, § 2.1 à 2.9 ;
- chapitre 13 : CE-PROG-02-C (écran du programme) et CE-PROG-04 (matrice).

**Figma** (lecture seule) : PROG 13, 16 à 21 ; PROG 14 et 14b ; planification avec paliers.

**Revues** : revue indépendante documentaire (`75bd7c10`, constats B01–B06, I01–I08, M01–M02, scénarios C01–C22) ; revue du plan v2 (`bb47054f`, constats F01–F13) ; contre-revue R2 (`af9b4412`, constats R2-01 à R2-06) ; contre-vérification R3 (`70fe956b`, constats R3-01 à R3-03).

## Réponse à la contre-vérification R3 (R3-01 à R3-03)

| Constat | Réponse | Où dans ce plan | Preuves et références | Normes modifiées | État |
|---|---|---|---|---|---|
| R3-01 Attribution, consommation, transitions, dates d'effet | T1 distingue à une frontière de phases trois notions : **attribution calendaire** (bande), **consommation**, **passage de palier**. Intégré : un repos à la frontière appartient à la phase qui commence et consomme sa durée. Inséré : il reste entre les phases, sans bande, attribué à aucune. Le passage « À la transition de phase » relève de D-668 et D-630 (lot 5) ; T1 ne le date pas et un repos seul n'est jamais une transition. Durée d'une phase : périodes × longueur **plus** fractions P3/P4 et fin effective M7. Invariant des phases écrit dans l'unité de chaque mode. Table des dates complétée par M4 (à l'enregistrement, jamais P8) et M5 (refus). Les cas de protection non déterminés (M1/M2 après démarrage, M8 sans occurrence passée ni commencée) ne deviennent pas des refus du domaine : ils sont traités au plan du lot 3, avant exposition. | § T1 (Trois dates, Marche chronologique, Invariants) ; Matrice C08, R2-01f | Calendrier § 3 (durée, repos à une transition, transition, fractions), § 4 (M1–M8) ; D-629, D-630, D-633, D-668, D-669 A06, P3, P4, P6, P7, P8. Exemple de contrôle de R3 calculé dans les deux modes | Aucune (classe D) | Corrigé |
| R3-02 Retour manuel au jour d'origine | Critère technique conservé (date enregistrée ≠ jour d'origine). La seule action existante est la modification de la date dans l'Agenda (`updateOccurrence`) ; aucune action « annuler le déplacement » distincte n'existe. Retour sur un jour d'origine **actif** : annulation du déplacement, convention existante conservée (cas 3). Retour sur un jour d'origine **déjà en repos** : les sources ne départagent pas annulation et placement explicite (AR-2) ; cas isolé en **Q1-1**, arbitré par Hermann le 11/12/2026 : **B**, placement volontaire, rendu, rappelé et compté. | § T2 (Critère du déplacement) ; Matrice R2-02a ; Ambiguïtés (Q1-1) ; Lots (précondition du lot 1) | `PlanningService.ts` l.260–297 (`updateOccurrence`, normalisation l.282 et l.295–296) ; recherche d'une action de rétablissement dans `src/` : aucune ; D-536 (4), AR-2, AR-3 | Registre D-630 ; calendrier § 1 (Q1-1) | Corrigé ; Q1-1 arbitrée (B) ; [révision 5 : critère de date remplacé par D-674 B2, voir T2] |
| R3-03 Lancement après l'édition | La garantie est symétrique. Lancement validé avant l'édition : détecté par l'empreinte, `ROLLBACK`, nouvelle projection. Édition validée avant le lancement : le lancement **revalide l'occurrence sous verrou** avant de persister l'exécution ; si elle a été retirée, aucune exécution n'est créée ni liée, aucune occurrence n'est ressuscitée. La phrase de la révision 3 qui rendait l'occurrence par la priorité 1 est remplacée. Empreinte calculée sur les faits lus pour la projection, avant le dialogue, et étendue aux dépendances (routines concernées, récurrence, composition, exclusions, versions). Rafraîchissement des rappels par `written` : vérifié directement, aucun ajout. | § T3 (Empreinte, Concurrence, Annuler) ; Matrice R2-03a | `SqliteExecutionRepository.ts` l.89–131 ; `ExecutionService.ts` l.212–258 ; `PlanningService.ts` l.156–163, 181–184, 699–717 ; `ExpoDatabase.ts` l.39–71 ; D-536, AR-2, AR-3, P8 | Aucune (classe D) | Corrigé ; mécanisme exact au plan du lot 1 |

## Intégration de D-674 et D-673 (révision 5, delta soumis à revue)

**Sources.** Registre, D-673 et D-674, sur la branche documentaire `docs/programmes-paliers-reconciliation-20261210` (commits `4f3280d7`, `c962b9d9` pour D-673 ; `997b1eb7` pour D-674), **non fusionnée** dans la branche du plan, sur instruction de Hermann. Précisions de Hermann du 11/12/2026, à mes questions :
- « Mode inséré : (i). Tout ce qui suit le repos est décalé de la durée du repos ; les séances reprennent à la fin du repos, dans le même ordre ; la date de fin recule d'autant ; aucune séance n'est perdue. On accepte qu'en mode glissant, avec un repos qui n'est pas un nombre entier de semaines, une routine définie par jours de semaine change de jour après le repos. »
- « « + Planifier une séance » : lecture confirmée. La séance du jour choisi reste, même un jour de repos (B3). Si la routine créée se répète, les séances suivantes suivent la règle A. »

| Élément | Effet sur le plan | Où |
|---|---|---|
| D-674 A, B1 : séances générées | Intégré : un créneau généré qui tombe un jour de repos est retiré (filtre). **Inséré : il est décalé** ; la répétition se déroule sur les jours actifs et chaque repos décale tous les créneaux suivants de sa durée. La révision 4 retirait le créneau dans les deux modes, ce qui perdait des séances en inséré (contraire à D-631 B, « en préservant leur durée ») ; aucune revue ne l'avait relevé | T1 (Inséré) ; T2 (Séances générées selon le mode) ; Matrice D674-a, D674-b |
| D-674 B2 : séance modifiée à la main | Toute modification de date **ou d'heure** dans l'Agenda rend la séance « placée à la main » : elle peut être sur un repos et y reste. Le changement d'heure seul n'est plus ordinaire ; Q1-1 est absorbée | T2 (priorité, reconnaissance) ; Matrice R2-02a, D674-c |
| D-674 B3 : séance créée à la main | Créneau ajouté dans le Plan ; première séance d'une routine créée par « + Planifier une séance » | T2 ; Matrice D674-d |
| D-674 Comptage | Une séance faite un jour de repos compte dans « réalisées / prévues » et pour « après N » : **Q5-1 close** | T2 (Comptage) ; Lot 5 ; Ambiguïtés |
| D-674 Modification globale | Une séance modifiée à la main garde sa date, même sur un repos : déjà assuré par D-536 (3) | T2 ; Matrice D674-e |
| D-673 | Rendu de la date de fin fixe (A-E2) : interrupteur « Date de fin fixe » en dernier dans la carte unique, cadenas bleu dans le résumé ; Figma PROG 13c (`14409:25937`). Précondition du lot 3 actualisée. Avec une fin fixe, la durée devient la variable et le début ne change qu'à la main : règle de domaine à reprendre au plan détaillé du lot 1 (échéance ferme du domaine) | Lots 1 et 3 ; Contexte du lot 1 |

**À traiter au plan détaillé du lot 1** (validé par Hermann) : identité d'une occurrence décalée en inséré et effet sur les exceptions, suppressions, traces, liens d'exécution, rang et rappels ; marque de modification manuelle de la date ou de l'heure ; marque de la première séance d'une routine créée par « + Planifier une séance » ; sort d'un créneau décalé au-delà de la borne de fin propre de la routine (isolé si les sources ne le règlent pas) ; règle D-673 de l'échéance ferme.

## Réponse à la contre-revue R2 (R2-01 à R2-06)

| Constat | Réponse | Où dans ce plan | Preuves et références | Normes modifiées | État |
|---|---|---|---|---|---|
| R2-01 Calendrier versionné, durée prescrite, ancrage | **Marche chronologique unique** : chaque jour est classé (actif ou repos) par la version en vigueur ce jour-là, et les quantités consommées (jours actifs, consommation de chaque phase) s'accumulent sur toutes les versions. La fin en inséré est le jour du L-ième jour actif **de ce calendrier composé** ; une transition est le jour où la consommation cumulée de la phase atteint sa durée. Chaque version enregistre son **ancrage** (S en vigueur) ; un jour passé ne se recalcule jamais avec le S courant. La date d'effet technique d'une version (premier jour non protégé) est distinguée de l'instant de validation et de la **date d'effet observable** propre à chaque mutation (P8, M3, M6, M7, P7) ; aucune opération n'est assimilée à P8. Versionnement limité au réglage du programme : les modifications ordinaires des routines ne sont pas versionnées (D-635, D-536). | § T1 (Marche chronologique, Trois dates, Ancrage, Bornes du programme) ; Migration (lot 1, `anchor_date`) ; Matrice F01, R2-01a à R2-01d | Calendrier § 1 (L), § 2 (règle commune, inséré), § 3 (durée d'une phase, repos à une transition), § 4 (M3, M6, M7), § 5 (ancrage, prospectif), § 7 (P7, P8) ; D-633, D-670, D-635, D-536. Calcul J1–J12 repris de R2 et cas inverses calculés dans la matrice | Aucune (choix techniques, classe D) | Corrigé ; détail du stockage au plan du lot 1 |
| R2-02 Propagation AR-2, AR-3 | T2 corrigé : rappels éligibles pour les exceptions selon les règles existantes (réglage, autorisation, date), jamais inconditionnels ; **ordre de priorité** du filtre ; critère de déplacement fondé sur la date enregistrée différente du jour d'origine (pas sur `manual.dateTime`) ; aucun rang nouveau. Interdictions générales annotées dans le registre (D-630, D-633, D-672), le chapitre 10, CE-PROG-02-C et le calendrier § 6, textes d'origine conservés. Portée de « comptée » pour le compteur de paliers isolée en **Q5-1**, avant le lot 5 seulement. | § T2 ; Lot 4 ; Préalables du lot 5 ; Matrice F02, C20, R2-02a à R2-02c ; Ambiguïtés | `occurrences.ts` l.32–35, 147–153, 160–200 (`manual.dateTime` l.188), 223–254 ; `PlanningService.ts` l.272–292 (date enregistrée aussi pour un simple changement d'heure) ; D-630, D-669 A04 et A09, D-672, AR-2, AR-3 | Registre D-630, D-633, D-669 A04, D-672 ; ch. 10 ; ch. 13 CE-PROG-02-C ; calendrier § 6 | Corrigé ; Q5-1 isolée (lot 5) |
| R2-03 Revalidation atomique, annulation | Contrôle décisif **dans la transaction**, après prise du verrou d'écriture : empreinte des faits protégés relue dans la même transaction ; divergence → `ROLLBACK`, nouvelle projection et nouvelle confirmation hors transaction ; aucune transaction ouverte pendant un dialogue. Annulation : brouillon ordinaire (aucune écriture) distinct de la création provisoire par « + Planifier une séance » (annulation compensatoire `discardModalWork`, préservée), avec rafraîchissement des rappels après compensation. | § T3 (étapes 4–5, Concurrence, Annuler) ; Matrice F04, R2-03a à R2-03c | `ExpoDatabase.ts` l.39–71 (nouvelle connexion, `BEGIN` différé, WAL) ; `ProgramService.ts` l.131–165, 202–214, 239–248 (`createdProgramId`) ; D-536, D-669 A07 | Aucune (classe D) | Corrigé |
| R2-04 Préparation hors Agenda (lot 5) | Inscrit comme **préalable obligatoire** au `PLAN_APPROVED` du lot 5, avec ses critères : rattachement automatique D-553 / RM-054b résolu avant le figement et revalidé au départ, rappel, parcours non éligible, palier en rattrapage (règle § 2.3 relevée : « palier actif » « au lancement »), prescription des séances restantes d'un parcours commencé. Table des chemins corrigée. Aucun développement au lot 1. | Lot 5, § Application et § Préalables du lot 5 (P5-A) ; table des lots ; PRESERVE | `ExecutionScreen.tsx` l.242, 480–490, 570 ; `PlanningService.ts` l.813–839 ; `ReminderOpenGate.tsx` l.14–30 ; `ExecutionService.ts` l.213–227 ; réconciliation § 2.3, § 2.4 ; D-553, RM-054b, D-536 | Aucune | Préalable inscrit ; fermeture au plan du lot 5 |
| R2-05 Passages pendant les repos, changement de nature (lot 5) | Inscrit comme **préalable obligatoire** au `PLAN_APPROVED` du lot 5 : plusieurs échéances dans un même repos (A04) avec exemple daté exigé, question isolée **Q5-3** si A04 ne départage pas ; changement de nature (A-P2) sans passage rétroactif sous une nature non en vigueur, consolidation avant la modification. | Lot 5, § Préalables du lot 5 (P5-B) ; Matrice F06, C15, A-P2 | D-669 A04, A09 ; D-671 A-P2 ; réconciliation § 2.4–2.7 bis ; D-668 | Aucune | Préalable inscrit ; fermeture au plan du lot 5 |
| R2-06 Annotation D-669 A01 | Phrase « Le moyen de marquer une échéance ferme reste à concevoir… » annotée comme remplacée sur le moyen (A-E2) ; seul le rendu exact reste à concevoir ; texte conservé. | Documents modifiés | Registre D-669 A01 | Registre D-669 A01 | Corrigé |

## Réponse aux constats F01 à F13

| Constat | Réponse | Où dans ce plan | État |
|---|---|---|---|
| F01 Calendrier historique | Calendrier **versionné par date d'effet** : chaque modification du réglage (repos, périodes, durée, phases) crée une version qui ne s'applique qu'à partir de sa date d'effet ; un jour est toujours calculé avec la version en vigueur ce jour-là. Invariant testé : la projection d'une nouvelle version est identique à l'ancienne sur tous les jours antérieurs à sa date d'effet. | § T1 ; Lot 1 ; Migration (lot 1) ; Tests F01 | Corrigé ; complété en révision 3 (R2-01 : marche chronologique, durée prescrite, ancrage, trois dates) |
| F02 Repos dans les occurrences | Règle appliquée **une seule fois**, dans `collectOccurrences`, sur la **date effective**, après résolution des exceptions ; le rang de rotation n'est pas modifié ; les occurrences commencées ne sont jamais filtrées ; une occurrence déplacée à la main ou un créneau ajouté à la main peut être posé sur un repos (AR-2, AR-3, arbitrés). Contexte transmis par un champ de donnée de la routine, rempli à un seul point de chargement. | § T2 ; Lot 1 ; Tests F02 ; Ambiguïtés | Corrigé ; complété en révision 3 (R2-02 : rappels, priorité du filtre, propagation normative ; Q5-1 isolée pour le lot 5) |
| F03 Numéros de migration | Inventaire fait : la chaîne 46–49 est **commune** (mêmes fichiers) à toutes les branches concurrentes. Protocole de coordination avant chaque migration et avant fusion ; renumérotation seulement d'une migration non fusionnée. | § T4 ; Risques | Corrigé |
| F04 Modifications atomiques | Brouillon en mémoire → projection pure des conséquences → confirmations → **une transaction SQLite** (`withExclusiveTransactionAsync`, déjà utilisé par le catalogue) → rappels reconstruits **après** validation, hors transaction. Interfaces lot 1 → lot 2 et comportement entre deux PR définis. | § T3 ; table des lots ; Tests F04 | Corrigé ; complété en révision 3 (R2-03 : contrôle dans la transaction, deux annulations) |
| F05 Palier avant le figement | Flux cible et chemins de préparation listés (complétés en révision 3 : rattachement automatique, rappel, parcours commencé, changement entre aperçu et départ), avec l'attendu de chacun ; le lien d'occurrence est porté par la séance préparée, ce qui rend impossible un lancement pour une autre occurrence. | Lot 5, § Application ; Tests F05 | Exigences intégrées ; préalable P5-A (R2-04) à fermer avant le `PLAN_APPROVED` du lot 5 |
| F06 Évaluation paresseuse | Dérivation pure et chronologique des passages (date d'effet ≠ date de constat) ; lecture sans écriture ; **consolidation** des passages dérivés aux seuls points d'écriture (lancement, modification de règle, de paliers, du calendrier, détachement), idempotente. | Lot 5, § Passage ; Tests F06 | Exigences intégrées ; préalable P5-B (R2-05) à fermer avant le `PLAN_APPROVED` du lot 5 |
| F07 Modèle des paliers | Exigences D-671 § 2.2–2.6 listées avec le besoin de donnée associé (référence d'époque, paramètre ajouté, changement de référence, modification tracée, incompatibilité, identités stables) et les opérations de matrice. | Lot 5, § Données et matrice | Exigences intégrées ; structure au plan du lot 5 |
| F08 Distance et GPS | Contrôle de compatibilité au lancement du lot 5 : référentiel des paramètres éligibles et types disponibles sur `main` à ce moment ; GPS et mode de mesure non éligibles ; rien d'anticipé. | Lot 5, § Distance ; Risques | Intégré |
| F09 Recouvrements, B16 | Lot 2b : distinction recouvrement informatif / collision effective / historique ; acceptation « Garder les deux » mémorisée par paire d'occurrences ; réévaluée seulement si l'une des deux change. | Lot 2b ; Migration (2b) ; Tests | Intégré ; détail au plan du lot 2b |
| F10 Couverture des tests | Matrice scénario → lot → niveau → attendu → preuve. | § Matrice de couverture | Corrigé ; complétée en révision 3 pour R2-01 à R2-05 seulement |
| F11 Échéance ferme, « Enregistrer » | Indicateur `end_fixed` (valeur initiale : non ferme, D-669 A01 « identifiée explicitement ») ; A-E1, A-E2, A-E3, A-P1 à A-P3 consolidés dans CE-PROG-02-C, D-669, D-671, bornage et réconciliation. | Migration (lot 1) ; Lot 3 ; Documents modifiés | Corrigé ; annotation D-669 A01 complétée (R2-06) ; rendu A-E2 attendu de Hermann |
| F12 Périmètres et barrières | Table des dépendances, préconditions, critères de sortie et barrières par lot ; comportement intermédiaire de chaque PR ; repos ponctuel reporté (AR-1, arbitré). | § Lots, table ; Ambiguïtés | Corrigé |
| F13 PRESERVE / CHANGE / FORBIDDEN | Liste complétée (catalogue, identité des routines, reprise d'exécution, lancement libre, etc.) sans retrait. | § PRESERVE / CHANGE / FORBIDDEN | Corrigé ; aligné en révision 3 sur R2-02 et R2-04 (rappels, rattachement automatique) |

## Suivi des constats de la revue documentaire précédente

| Constat | État | Preuve |
|---|---|---|
| B01, B02, I01, I07, M01 | Corrigé (doc) | PR #470 |
| B03, B04 | Corrigé (doc) | Calendrier, D-670 (PR #472) |
| B05, I06 | Corrigé (doc) ; A-P1 à A-P3 validés et consolidés | D-671 (PR #474) ; complément D-671 de cette révision |
| B06 | Corrigé : brouillon et « Terminer la phase » (D-669 A07, D-670), « Enregistrer » (A-E1) ; échéance ferme intégrée (A-E2) — **à approfondir avant le lot 3** : rendu exact | CE-PROG-02-C, D-669 A01 |
| I02, I03 | Corrigé (doc) | D-672 (PR #474, `b5102590`) |
| I04 | Corrigé (règle D-634) ; appliqué à l'écran du programme au lot 3 ; autres écrans **reportés** | Lot 3 |
| I05 | Corrigé par ce plan (besoins de données) | § Migration |
| I08 | Corrigé : une seule confirmation, celle de « Terminer la phase » | D-633, D-670 |

## PLAN

### TÂCHE

PROG-PPR. Une Issue par lot ; les numéros `Txx-Sxx`, la base Git, le mode et l'écrivain sont désignés avant chaque autorisation d'écriture. **L'approbation de ce plan directeur ne vaut pas autorisation d'implémenter un lot.**

### COMPRÉHENSION

**Existant** (code de `main` `a8f26feb`, lecture ciblée) :
- `Program` porte nom, objectif, `startDate`, `endDate`, suivi de la douleur et `terminatedAt`. Une routine est rattachée par `routines.program_id`. L'appartenance d'une occurrence au programme se calcule par date (`programMembership.ts`, RM-275).
- Les occurrences sont calculées par `collectOccurrences` (`src/domain/planning/occurrences.ts` l.223–254) : dates produites par la récurrence (`producedDates`), rang incrémenté pour chaque date produite, exclusions (`routine.exclusions`), exceptions enregistrées rattachées par jour d'origine (`overrides`), occurrences déplacées ou commencées qui ne sont plus produites, créneaux ajoutés (`added`), traces de suppression (`deleted`). Toutes les lectures passent par `RoutineRepository.list` (via `PlanningService`, l.192 et suivantes) ou par `ReminderScheduler.deps.listRoutines`.
- `ProgramService.updateProgram` (l.150–165) écrit le programme seul ; `applyRoutineChanges` (l.202–214) et `removeShortenedSlots` (l.232–237) font des écritures successives, sans transaction ; `discardModalWork` (l.243–248) annule par écritures compensatoires. `Database.withExclusiveTransactionAsync` existe (`Database.ts` l.14) et est utilisé par `SqliteCatalogueRegistry`.
- Le contenu d'une séance est figé par `ExecutionService.prepare(sessionId)` (l.213, `createSessionSnapshot` l.216) ; le lien d'occurrence n'arrive qu'à `start(prepared, occurrence?)` (l.227). Appels : `ExecutionScreen.tsx` l.242 (`prepare`), l.490 (`start`), l.570 (parcours : `prepare` par séance).
- L'écran du programme est une feuille iOS (`ProgramSheetScreen.tsx`). Il n'existe ni phase, ni repos, ni palier.
- Base : version 45 sur `main`. Migrations concurrentes : § T4.

**Cible.** Les règles des documents du référentiel. Ce plan n'en crée aucune ; les choix techniques sont signalés comme tels.

### ARCHITECTURE TRANSVERSE (choix techniques, classe D sauf mention)

#### T1 — Calendrier versionné (F01)

- **Principe.** Le réglage temporel d'un programme (mode et longueur des périodes, repos, durée prescrite, intégré/inséré, phases avec leur identité stable, nombre de périodes et ajustements en jours) est enregistré par **versions datées**. Une version a une date d'effet. Le calendrier d'un jour J (jour actif ou de repos, phase, période) est calculé avec la version en vigueur à J.
- **Trois dates, distinctes** (R2-01) :
  - l'**instant de validation** : la transaction de T3 ;
  - les **jours protégés** : les jours passés et la journée en cours. Leur classement (actif ou repos), leur phase et leur période ne changent jamais (D-536, P8) ;
  - la **date d'effet observable**, propre à chaque opération et fixée par sa règle, jamais assimilée à P8 :

| Opération | Date d'effet observable (règle) |
|---|---|
| Ajouter, modifier, supprimer un repos | Demain (P8) |
| M1, M2 : ajouter des phases | Selon M1 et M2. Les jours protégés gardent leur phase, ou leur absence de phase (invariant de préfixe). Après le démarrage, une coupure qui tomberait dans les jours protégés n'est pas réglée par les sources : ce plan n'ajoute aucun refus au domaine ; le cas est traité au plan du lot 3, premier lot qui expose M1 et M2, avant leur exposition, par arbitrage ciblé si nécessaire (R3-01). [Révision 3 remplacée : « est refusée avec sa raison (M5, D-536) ».] |
| M3 : supprimer une phase future | À l'enregistrement (P6). Elle ne porte que sur des jours futurs |
| M4 : supprimer quand il reste deux phases | Retour à « Sans phase » à l'enregistrement, sur les jours futurs, comme M3 ; P8 ne s'applique pas à une suppression de phase future. Préconditions de M4 et M5 conservées. Les jours protégés gardent leur phase dans l'historique. Le passage des paliers « À la transition de phase » en Manuel (D-669 A10) relève du lot 5 |
| M5 : phase passée ou en cours | Suppression refusée avec sa raison. La phase passée reste dans l'historique ; la phase en cours se termine par « Terminer la phase » (M7) |
| M6 : allonger ou raccourcir une phase | Jours futurs de la phase concernée et des suivantes (D-670). Une durée inférieure à ce que la phase en cours a déjà consommé est refusée : « Terminer la phase » en est le moyen (M7) |
| M7 : terminer la phase | Calendaire : fin de la semaine en cours. Glissant : ce soir, la phase suivante commence demain (P7) |
| M8 : changer de mode | Refusé dès qu'une occurrence est passée ou commencée (D-633). Sans occurrence passée ni commencée, il reste permis, même si S est passé ; son effet sur les périodes futures, les jours protégés gardant leur classement, n'est pas réglé par les sources et est traité au plan du lot 3, sans refus ajouté par ce plan |
| Durée ou fin du programme | Jours futurs. Échéance ferme : D-669 A01, A-E2. Bornes liées : D-635, au lot 2 |

  La **date d'effet technique** d'une version (`effective_from`) est le premier jour non protégé, c'est-à-dire demain. C'est une borne de calcul, pas une règle métier : la version porte le contenu qui produit, pour chaque opération, sa date observable. Par exemple, pour M7 en calendaire, la version qui prend effet demain fait finir la phase dimanche. Tant que le programme n'a pas commencé, la version unique est remplacée : il n'y a pas de passé à protéger.
- **Marche chronologique** (R2-01). Le calendrier est calculé par **une seule marche, jour par jour depuis l'ancrage**. Chaque jour est classé par la version en vigueur ce jour-là. Les **quantités consommées s'accumulent sur toutes les versions** :
  - jours actifs consommés ;
  - pour chaque phase, sa consommation : en inséré, ses jours actifs ; en intégré, ses jours du calendrier (calendrier § 3).

  La projection future part de cet état consommé, sans recalculer le passé. Il en découle :
  - **Inséré** : E est le jour où le cumul des jours actifs atteint la durée prescrite L de la version en vigueur. L reste ainsi exactement respectée sur le calendrier composé (calendrier § 1 et § 2). Les séances générées des routines suivent le même décalage : chaque repos décale tous les créneaux suivants de sa durée, dans le même ordre, et aucun n'est perdu (D-674 A, révision 5 ; voir T2).
  - **Intégré** : E = S + L − 1, comme aujourd'hui. Un repos qui dépasse E est tronqué (P2).
  - **Durée d'une phase** (R3-01) : ses périodes saisies × la longueur de période, **plus** les fractions et ajustements validés : fraction initiale calendaire rattachée à la première phase (P4, D-669 A06), extension de la dernière phase jusqu'à E (fraction finale, P3, D-633), fin effective de « Terminer la phase » (M7, P7). Ce n'est donc pas une stricte multiplication.
  - **Fin d'une phase** : le jour où sa consommation cumulée atteint cette durée, dans la version en vigueur. Une transition passée garde sa date. Une phase passée garde sa durée effective.
  - **Trois notions distinctes à une frontière de phases** (R3-01, calendrier § 3) :
    - **attribution calendaire** (bande de la phase). En **intégré**, un repos qui tombe à la frontière appartient à la phase qui commence et consomme sa durée : la bande de la phase suivante commence le lendemain de la fin de la précédente, repos compris, et sa première séance suit le repos. En **inséré**, le repos se place entre les deux phases, sans bande, et n'est attribué à aucune : la phase suivante commence au premier jour actif qui suit ;
    - **consommation** : en intégré, les jours du calendrier de la bande, repos compris ; en inséré, les jours actifs seulement ;
    - **passage de palier** « À la transition de phase » : il n'est pas fixé par la date de bande. Il relève de D-668 et D-630 (passage à chaque transition vers la prochaine phase d'exécution ; la reprise de la même phase après un repos n'est pas une transition ; un repos entre deux phases reporte le passage à l'entrée dans la phase suivante) et s'applique au lot 5. T1 fournit, pour chaque phase, la date de début de sa bande et son premier jour actif ; il ne fixe pas le jour du passage. Un repos seul n'est jamais une transition de palier. Aucune décision nouvelle sur le franchissement.
  - **Exemple de contrôle** (C08, calcul arithmétique) : programme de 10 jours, deux phases de 5 jours, repos de 2 jours tous les 7 jours, ancré sur S.
    - **Intégré** : repos J6–J7. A couvre J1–J5. B couvre J6–J10, repos compris ; ses jours actifs sont J8–J10. E = J10. Une bande B commençant à J8 raccourcirait B ou décalerait E : exclu.
    - **Inséré** (10 jours actifs, deux phases de 5 jours actifs) : A couvre J1–J5. Le repos J6–J7 est hors phase. B couvre J8–J12. E = J12 ; le repos suivant, J13–J14, est au-delà de E.
  - **Exemple de R2** (calcul arithmétique) : 10 jours actifs prescrits, inséré, aucun repos au départ. À J5, ajout d'un repos de 2 jours tous les 5 jours ; il prend effet à J6 (P8). J4 et J5 restent actifs. Le premier repos applicable est J9–J10, ancré sur S. On obtient J1–J8 actifs, J9–J10 en repos, J11–J12 actifs, et une fin à J12 avec exactement 10 jours actifs. Recalculer la nouvelle version depuis S comme si elle avait toujours été en vigueur donnerait une fin à J16 et 12 jours actifs : le plan exclut ce calcul.
- **Invariants, vérifiés par des tests de propriété sur des suites de mutations** :
  1. **Préfixe** : la projection d'une nouvelle version est identique à la précédente sur tous les jours antérieurs à sa date d'effet technique, et pour chaque opération jusqu'à sa date d'effet observable.
  2. **Durée** : en inséré, le nombre de jours actifs de S à E est égal à L ; en intégré, E − S + 1 = L.
  3. **Phases**, si le programme en a (R3-01). En **inséré**, la somme des jours actifs consommés par les phases est égale à L ; les repos placés entre deux phases ne sont attribués à aucune. En **intégré**, les bandes des phases se suivent sans trou ni chevauchement de S à E, repos compris. Les transitions passées sont inchangées. Sans phase, cet invariant ne s'applique pas.

  Une mutation qui violerait un invariant est refusée par le domaine avec sa raison. Seules les interdictions écrites dans les sources sont des refus : supprimer une phase passée ou en cours (M5), raccourcir la phase en cours sous sa consommation (M6, M7), changer de mode après une occurrence passée ou commencée (M8). Un cas que les sources ne règlent pas n'est pas transformé en refus (M1, M2 et M8 dans la table des dates) ; il est traité au plan du lot qui l'expose. La protection porte sur le préfixe antérieur au changement ; elle ne décale pas une opération validée qui prend effet à l'enregistrement (M3, M4).
- **Conséquences.** Après réouverture, on retrouve à l'identique : les repos et jours actifs passés, la journée en cours, les dates effectives des phases passées et les transitions passées. Cela vaut aussi pour les occurrences jamais exécutées : chacune est recalculée avec la version de son jour. Les volumes historiques (D-672) se calculent jour par jour avec la version du jour.
- **Ancrage** (R2-01). Les repos se comptent depuis S (D-633, calendrier § 5) [Précisé le 12/12/2026 par D-690 : les repos se comptent depuis la date du premier repos F, persistée dans le réglage de la version ; l'ancrage reste celui des phases et de la fin] :
  - chaque version **enregistre son ancrage**, le S en vigueur à sa création ;
  - un jour est classé avec l'ancrage de sa version, jamais avec le S courant. Lire depuis le seul début courant ne suffit pas si une borne a changé ;
  - avant le démarrage, changer le début remplace la version unique, avec le nouvel ancrage ;
  - [Précisé le 12/12/2026 par D-690 pour les repos : les repos sont calés sur la date du premier repos F, choisie par l'utilisateur (par défaut S + c − r), non plus sur le début ; changer la date de début ne les déplace pas ; si le nouveau début tombe après F, la série garde son rythme et le premier repos devient le premier de la série postérieur au début. Les phases et la fin suivent toujours le nouveau début. F et la date du dernier repos sont persistées dans le réglage de chaque version (migration 053). Livré sur `programmes/structure-d690-20261212`. Texte d'origine conservé ci-dessous.] après le démarrage, **changer la date de début recale tout ce qui est à venir sur le nouveau début** : repos, phases et fin selon D-673 ; le passé reste inchangé (Q3-1, Hermann, 11/12/2026 : « B. Changer la date de début recale tout ce qui est à venir sur le nouveau début (repos, phases, fin selon la règle de D-673) ; le passé reste inchangé. On change la date de début pour corriger la référence du programme ; garder le rythme de l'ancien début créerait deux références. L'écart irrégulier entre le dernier repos passé et le premier repos recalculé est accepté. »). La nouvelle version, effective demain (P8), porte le nouveau début comme ancrage ; les versions passées gardent le leur, si bien que les jours protégés ne changent pas. Au lot 1, sans effet visible (aucun repos ni phase) ; testé au lot 1 sur le domaine, exposé au lot 3. [Révision 4 remplacée : « relève des règles de bornage du programme (B09, B10, D-635) et de D-633 […] vérifiée dans les sources au plan du lot 3 […] isolée avant ce lot ».]
- **Périmètre du versionnement.** Seul le réglage temporel du programme est versionné. Les bornes et les modifications ordinaires des routines ne le sont pas : elles gardent leurs mécanismes existants (D-536, exceptions d'occurrence) et le bornage D-635 (lot 2).
- Structure SQLite proposée au § Migration ; elle pourra être ajustée au plan du lot 1 sans changer ces garanties. Il reste à choisir au plan du lot 1 entre deux formes de l'état consommé : calculé par la marche, ou mis en cache à la date d'effet. Si l'état est mis en cache, il est recalculable et vérifié par les tests.

#### T2 — Repos dans le moteur d'occurrences (F02)

- **Un seul calcul.** La règle est appliquée dans `collectOccurrences`, et nulle part ailleurs. Aucun service ne filtre les jours de repos lui-même.
- **Contexte transmis.** `Routine` reçoit un champ de donnée facultatif, `programRestDays` : les intervalles de repos du programme, déjà résolus par version (T1), avec leur mode (intégré ou inséré). Il est rempli à un **seul point**, le chargement des routines (`SqliteRoutineRepository.list` et `get`), qui lit les versions du calendrier du programme rattaché. Toutes les lectures (Agenda, Journal, Semaine, Plan, rappels, statistiques, programme) en héritent. Une routine sans programme n'a pas ce champ : sortie strictement identique (test de non-régression sur un jeu de routines existantes).
- **Règle** (révision 5) : **D-674** (Hermann, 11/12/2026). Une séance **générée** par la planification n'est jamais placée un jour de repos ; une séance **placée ou modifiée à la main** peut l'être et y reste, y compris si un repos est ajouté ou déplacé ensuite.
- **Séances générées selon le mode** (D-674 A, B1 ; précision de Hermann du 11/12/2026, citée en tête du rapport) :
  - **intégré** : un créneau généré qui tombe un jour de repos est retiré (cas 3 ci-dessous) ;
  - **inséré** : la répétition de la routine se déroule sur les seuls jours actifs. Chaque repos décale tous les créneaux suivants de sa durée, dans le même ordre : aucun créneau généré ne tombe un jour de repos, aucun n'est perdu, et la fin du programme recule d'autant (T1). En glissant, une routine définie par jours de semaine peut changer de jour après un repos qui n'est pas un nombre entier de semaines (accepté par Hermann) ; en calendaire, le repos inséré est un multiple de 7 jours (D-632, A03). La correspondance entre la date issue de la répétition et la date réelle est calculée par la marche de T1, dans `collectOccurrences`, au même point unique. Un repos ajouté ou modifié ne décale que les créneaux à partir de sa date d'effet (demain, P8) ; les jours protégés et les occurrences commencées ne bougent pas ;
  - **à traiter au plan détaillé du lot 1** (validé par Hermann) : les occurrences sont identifiées par leur jour d'origine (`key`). Un décalage touche donc les exceptions et suppressions enregistrées, les traces, le lien des exécutions (`occurrence_executions`), le rang de rotation et les rappels. Le plan du lot 1 fixe l'identité d'une occurrence décalée (par exemple une clé sur la date issue de la répétition, avant décalage) et la migration éventuelle. Il traite aussi le sort d'un créneau décalé au-delà de la borne de fin propre de la routine (D-635, lot 2), isolé s'il n'est pas réglé par les sources.
- **Où s'applique la règle.** Sur la **date effective** de chaque occurrence résolue, après décalage éventuel (inséré) et rattachement des exceptions. Le jour est classé par la version de T1 en vigueur ce jour-là ; un jour protégé garde donc son classement. **Ordre de priorité**, le premier cas applicable l'emporte :
  1. **Occurrence commencée** (`startedAt` enregistré, ou exécution rattachée) : toujours rendue, à sa date. Elle n'est jamais retirée (D-536).
  2. **Séance placée ou modifiée à la main** (D-674 B2, B3) : toujours rendue à sa date effective, que le jour soit actif ou de repos, y compris si le repos est ajouté ou déplacé ensuite. Elle est prévue, comptée et éligible aux rappels comme une autre. Trois cas :
     - **date ou heure modifiée à la main** dans l'Agenda (`updateOccurrence`, D-536 (4)), y compris un simple changement d'heure et un retour sur la date et l'heure prévues (B2 ; Q1-1) ;
     - **créneau ajouté à la main** dans le Plan (`added`, D-554, B3) ;
     - **première séance d'une routine créée par « + Planifier une séance »**, au jour choisi (B3). Si la routine se répète, les séances suivantes sont générées (cas 3).

     Aucune autre exception manuelle (séances, rappel) ne rend une occurrence admissible sur un repos ; les groupes séances et rappel restent indépendants (D-536).
  3. **Séance générée** : toute autre occurrence. En intégré, si sa date effective est un jour de repos, elle n'est pas rendue : ni prévue, ni manquée, ni rappelée. C'est un filtre, pas une suppression : aucune donnée n'est effacée, et l'occurrence revient si le repos est retiré. En inséré, elle ne tombe jamais sur un repos (décalage).
  4. **Trace de suppression** (`deleted`, D-568) : elle suit le sort de l'occurrence dont elle est la trace, selon les cas 2 et 3. Sur un jour protégé, elle reste rendue, car un repos créé plus tard ne touche jamais un jour protégé (T1).
- **Reconnaissance de la modification manuelle** (choix technique, classe D). Le drapeau `manual.dateTime` (`occurrences.ts` l.188), vrai dès qu'une date ou une heure est enregistrée, correspond à D-674 B2. Deux compléments, dont la forme est fixée au plan du lot 1 :
  - aujourd'hui, une modification qui ramène la date et l'heure aux valeurs de la routine efface l'exception (`PlanningService.ts` l.282, l.295–296). Le lot 1 conserve une marque de modification manuelle de la date ou de l'heure, sans changer les groupes séances et rappel ;
  - la première séance d'une routine créée par « + Planifier une séance » porte une marque à la création.

  Le changement global d'une routine conserve ces séances à leur date (D-674 ; D-536 (3)).
  [Révision 4 remplacée : critère « date enregistrée différente du jour d'origine », changement d'heure seul traité comme ordinaire, et retour au jour d'origine distingué selon que ce jour est actif ou déjà en repos. Remplacée par D-674 B2.]
- **Rang de rotation.** Il n'est pas modifié. Pour les occurrences produites, il est compté sur toutes les dates produites, avant le retrait éventuel, comme pour une exclusion (`occurrences.ts` l.32–35, l.232–239 : « un retrait ne décale pas le motif des suivantes »). Un créneau ajouté (AR-3) reste hors répétition et hors rotation (l.147–153, l.247–251). T2 n'introduit aucun rang pour ces exceptions. En inséré, le décalage conserve l'ordre des créneaux, donc leur rang.
- **Journée en cours.** Garantie par T1 (aucune version n'a d'effet aujourd'hui).
- **Rappels** (R2-02). Ils sont calculés depuis les mêmes occurrences, sans second filtre de repos dans `ReminderScheduler` ni dans le Plan :
  - **aucun rappel** n'est produit pour une séance générée retirée par un repos intégré (cas 3) ;
  - une occurrence commencée, ou placée ou modifiée à la main (cas 1 et 2), rendue un jour de repos, reste **éligible** aux règles de rappel existantes : réglage de rappel de l'occurrence ou de la routine, autorisation des notifications, date à venir. Aucun rappel inconditionnel n'est créé : un rappel désactivé reste désactivé.
- **Comptage.** Une occurrence rendue un jour de repos (cas 1 et 2) compte dans « prévues » et « réalisées » du plan du programme selon D-672, et porte sa marque, sans créer de phase d'exécution supplémentaire. Le jour garde sa nature de repos au sens du calendrier (§ 1). Complétée, elle compte aussi pour le passage de palier « après N » (D-674 ; **Q5-1 close**).

#### T3 — Édition transactionnelle du programme (F04)

- **Étapes**, dans cet ordre :
  1. **Brouillon** en mémoire : programme, version de calendrier proposée, rattachements et détachements, bornes de routines.
  2. **Projection** (fonction pure) : nouvelles dates, version, occurrences futures ajoutées ou retirées par routine, bornes liées suivies, conflits d'échéance ferme, incohérences de dates propres.
  3. **Confirmations** à l'écran, à partir de la projection (O1, B21, D-670, M7, A07) ; aucune écriture.
  4. **Empreinte** (R3-03) : elle est calculée sur **les faits effectivement lus pour la projection**, au moment de la projection, avant le dialogue. Une empreinte neuve n'est jamais prise après la confirmation d'une projection plus ancienne. Elle couvre tout ce qui peut changer le résultat de l'opération :
     - version du calendrier en vigueur et versions futures déjà enregistrées ;
     - ligne du programme ;
     - liste des routines concernées : rattachées, à rattacher, à détacher ;
     - pour chacune : sa ligne (récurrence, composition, horaire, rappel, bornes), ses exclusions et exceptions enregistrées, ses occurrences commencées jusqu'à la dernière date touchée ;
     - au lot 5, les passages de palier.

     Ce n'est pas un nouveau schéma : c'est la condition de validité de la relecture de l'étape 5.2. Aucune écriture à cette étape.
  5. **Persistance atomique, avec contrôle décisif dans la transaction** (R2-03). Une seule transaction `withExclusiveTransactionAsync` couvre toutes les écritures : programme, version, rattachements, bornes, exclusions d'occurrences futures et, au lot 5, consolidation des paliers. Les dépôts concernés reçoivent une variante qui écrit dans la transaction fournie. Dans la transaction, dans cet ordre :
     1. **prise du verrou d'écriture**, par une première écriture sur la ligne du programme ou par un `BEGIN IMMEDIATE` (le choix revient au plan du lot 1, sans changer le comportement de la transaction du catalogue). L'implémentation actuelle ouvre une nouvelle connexion avec un `BEGIN` différé, en WAL (`ExpoDatabase.ts` l.39–71). Le verrou doit donc être pris avant le contrôle ;
     2. **relecture de l'empreinte dans la transaction** et comparaison avec celle de la projection ;
     3. si elle diverge, par exemple parce qu'une occurrence a commencé entre-temps, la transaction lève une erreur typée et est annulée (`ROLLBACK`), sans écriture. L'écran refait la projection et redemande les confirmations **hors transaction** ;
     4. si elle est identique, les écritures, puis `COMMIT`.

     **Aucune transaction n'est ouverte pendant un dialogue.**
- **Concurrence avec un lancement** (R2-03, R3-03). Les deux ordres de validation sont garantis :
  - **lancement validé avant l'édition** : le démarrage d'une occurrence (`ExecutionService.start`) est enregistré avant la prise du verrou. L'empreinte relue à l'étape 5.2 diverge ; la transaction est annulée, la projection refaite et confirmée de nouveau ;
  - **édition validée avant le lancement** : le lancement revalide l'occurrence avant de persister l'exécution. Point de contrôle proposé : la transaction de `SqliteExecutionRepository.create`, qui insère `executions` puis `occurrence_executions` (l.89–131) sans revalider aujourd'hui l'occurrence. Après la prise du verrou d'écriture, l'occurrence liée y est résolue de nouveau sur l'état validé : routine, calendrier, exclusions, exceptions. Si elle est toujours admissible à sa date, le comportement existant est inchangé. Sinon, retirée par un repos, une borne ou une exclusion, la transaction est annulée sans écriture : aucune exécution n'est créée ni liée à un créneau retiré, aucune occurrence retirée n'est ressuscitée, aucun rattachement libre ni report sur une autre occurrence n'est inventé. `ExecutionService.start` ne publie l'exécution active qu'après `create` (l.236–256) : rien n'est donc lancé. L'écran recharge l'Agenda ; message existant ou nouvelle demande, au choix du plan du lot 1 ;
  - un lancement qui arrive **pendant** la transaction d'édition attend le verrou ou échoue en `SQLITE_BUSY`, car aucun `busy_timeout` n'est posé aujourd'hui. Après l'attente, il relève du cas précédent. Le plan du lot 1 vérifie ce comportement et la reprise sur les connexions réelles ; une base de test à connexion unique ne le démontre pas à elle seule.

  [Révision 3 remplacée : « Validé **après**, le démarrage enregistre l'occurrence comme commencée : elle est rendue par la priorité 1 de T2 (D-536), même si l'édition l'avait retirée. » D-536 protège une occurrence déjà commencée au moment d'une modification ; il n'autorise pas un lancement fondé sur un contexte périmé.]

  Le plan du lot 1 choisit le mécanisme minimal (première écriture ou `BEGIN IMMEDIATE`, jamais imbriqué dans un `BEGIN` existant) et le point de contrôle, sans calcul de palier ni modification du moteur d'exécution générique. La garantie est livrée au lot 1 avec la transaction d'édition, quelle que soit l'opération qui retire l'occurrence ; elle n'est pas reportée au lot 5. Le lancement libre, sans occurrence, n'est pas concerné. Aucun test ne modifie la journée en cours : par P8, une occurrence admissible aujourd'hui ne devient pas repos aujourd'hui.
  6. **Rappels** : `ReminderScheduler.refresh()` **après** la validation, hors transaction. Il reconstruit tout et est idempotent ; un échec est sans effet sur les données et se rattrape au prochain rafraîchissement (démarrage, retour au premier plan, écriture suivante). Les rappels ne sont jamais présentés comme faisant partie de la transaction.
- **Échec** pendant la transaction : annulation complète (`ROLLBACK`), brouillon conservé à l'écran, message d'échec existant ; aucune mutation partielle.
- **Annuler** (croix) : deux cas distincts (R2-03).
  - **Brouillon ordinaire** : le brouillon est abandonné. Aucune écriture de programme, de version, de bornes, d'occurrences ni de rappels.
  - **Création provisoire suivie de compensation** :
    - « + Planifier une séance » enregistre la routine à sa création. Pour un programme nouveau, il enregistre aussi le programme avant la planification (`createdProgramId`).
    - À l'annulation, `discardModalWork` (`ProgramService.ts` l.239–248) supprime ces routines, détache, puis supprime le programme provisoire s'il n'a aucune exécution. C'est une annulation **compensatoire, faite d'écritures**. Elle est **préservée à l'identique** (PRESERVE) et n'est pas présentée comme transactionnelle.
    - Le lot 1 vérifie par un test qu'aucun rappel orphelin ne subsiste après la compensation. `PlanningService.deleteRoutine` passe par `written` (l.699–717), qui appelle `refreshReminders`, donc `reminders.refresh`, et journalise un échec (l.156–163, l.181–184). Vérifié directement à `a8f26feb` par R3 et relu pour la révision 4 : aucun second rafraîchissement n'est ajouté. [Révision 3 remplacée : « dont le rafraîchissement des rappels est à confirmer au plan du lot 1. S'il manque, il est ajouté après la compensation ».]
    - La protection de l'historique est vérifiée : une routine provisoire qui aurait une occurrence commencée suit la règle existante de suppression d'une routine avec historique (`deleteRoutine`, D-540), sans traitement nouveau.
- **« Terminer la phase »** (A07) : avec un brouillon modifié, Enregistrer ou Annuler d'abord ; puis l'action passe par les mêmes étapes 2 à 6.
- **Interfaces lot 1 → lot 2.** Le lot 1 livre la projection calendrier (version, jours de repos, occurrences retirées par le repos) et le point d'extension « conséquences des bornes » de la projection, sans règle de bornage. Le lot 2 branche le bornage (D-635) sur ce point d'extension.

#### T4 — Coordination des migrations (F03)

- **Inventaire** du 10/12/2026 (`git fetch`, lecture de `constants.ts` et de `migrations/` sur chaque branche distante) :

| Version | Contenu | Branches (fichier identique) |
|---|---|---|
| 46 | Format objet (D-618 à D-626) | `feat/formats-presentation-champs`, `feat/distance-lot-1-socle-exercice-libre`, `recette/agenda-axe-20261124`, `diag/*`, `docs/analyse-soubresaut-composition-20261210`, `spike/e4-reanimated-deplacement`, `claude/admiring-babbage-5v0tzs`, `claude/media-cloud-comparaison` |
| 47 | Format d'un modèle dans un circuit | mêmes branches, sauf les deux `claude/*` |
| 48 | Récupération entre les blocs | idem |
| 49 | Distance (D-656, RM-284) | idem |

  Une seule chaîne concurrente, 46 → 49, partagée. Aucune autre migration au-delà de 45 n'a été trouvée.
- **Protocole avant chaque migration** (au codage d'un lot) :
  1. relever la version de `main` et refaire l'inventaire ci-dessus ;
  2. fixer l'ordre d'intégration avec Hermann si une chaîne concurrente n'est pas encore sur `main` ;
  3. numéroter la migration du lot à la suite de la dernière version qui sera intégrée **avant** elle (aujourd'hui : 50 si la chaîne 46–49 est intégrée d'abord) ; ne pas prendre un numéro qui laisse un trou dans la chaîne applicable ;
  4. consigner le numéro et l'inventaire dans le rapport du lot.
- **Avant la fusion** : refaire l'inventaire ; si l'ordre a changé, renuméroter **uniquement** la migration non fusionnée du lot ; rejouer la chaîne complète depuis 45 avec des données existantes. Une migration déjà fusionnée n'est jamais réécrite.

### LOTS

Chaque lot est livré par sa propre PR vers `main`, avec rapport de mission, contrôle de synchronisation code / doc et liste des vérifications iPhone.

| Lot | Périmètre | Dépend de | Préconditions | Comportement à l'intégration | Critères de sortie | Barrières |
|---|---|---|---|---|---|---|
| 1 | Modèle, calendrier versionné, phases (domaine), repos dans les occurrences, échéance ferme (domaine), transaction d'édition | — | `PLAN_APPROVED` du lot ; T4 fait ; Q1-1 arbitrée (B, 11/12/2026) et absorbée par D-674 ; D-673 et D-674 accessibles dans la documentation de la branche du lot (mode d'intégration de la branche documentaire décidé par Hermann ; aucune fusion faite ici) ; décalage en inséré traité au plan détaillé du lot | Aucun programme n'a de repos ni de phase (aucune interface pour les créer) : comportement visible identique ; seules les données et le moteur changent | Tests T1, T2, T3, migrations, non-régression des routines sans programme | Revue d'implémentation ChatGPT |
| 2 | Bornage strict D-635 sur l'écran actuel (dialogue « Ajuster les dates » / « Annuler », bornes liées, dates bornées) | 1 | Lot 1 fusionné | La feuille actuelle utilise le nouveau dialogue ; D-564/D-566 remplacés | B01–B13, B17–B21, B24 ; A-E3 | Revue ChatGPT ; contrôle iPhone des dialogues |
| 2b | Recouvrements et collisions | 2 | Lot 2 fusionné ; peut avancer en parallèle de 3 ou 4 sur une branche distincte, migration coordonnée (T4) | Signalements ajoutés aux flux existants | B14–B16, B22, B23 | Revue ChatGPT ; contrôle iPhone |
| 3 | Écran du programme en plein écran : phrase de réglage, repos, phases, D-670, A07, échéance ferme (écran), « Enregistrer » (A-E1), marges D-634 | 1, 2 | Lots 1 et 2 fusionnés ; rendu A-E2 fourni par D-673 (interrupteur « Date de fin fixe » dans la carte unique, cadenas ; Figma PROG 13c `14409:25937`) [révision 4 : « livré par Hermann pour la seule partie échéance ferme »] [révision 4 : « ancrage des versions après un changement de début vérifié dans les sources » ; arbitré, Q3-1 B] | La feuille est remplacée ; repos et phases deviennent saisissables | C01–C13, C21, C22, A-E1, A-E2 | Revue ChatGPT ; **validation visuelle Hermann** |
| 4 | Plan du programme : trois vues, comptage et navigation (D-672) | 1, 3 | Lot 3 fusionné | Le plan s'ajoute à l'écran du programme | C20, D-672 | Revue ChatGPT ; **validation visuelle Hermann** |
| 5 | Paliers, premier lot : paramètres d'exécution | 1, 2, 3 ; 2b pour la cohabitation | Lots 1–3 fusionnés ; préalables P5-A (R2-04) et P5-B (R2-05) fermés ; Q5-1 close par D-674 ; Q5-2 et Q5-3 arbitrées le 11/12/2026 ; plan détaillé du lot 5 approuvé ; contrôle Distance (F08) | Paliers créables ; appliqués au lancement | C14–C17, C19, A-P1–A-P3, F05, F06 | Plan propre revu ; revue ChatGPT ; **validation visuelle Hermann** |
| 6 | Planification par palier (D-669 P1) | 5 | Lot 5 fusionné ; plan détaillé du lot 6 approuvé | — | C18 | Plan propre revu |

Interactions : le lot 5 ne change ni les dates, ni la fréquence, ni la composition des occurrences ; il ne crée donc ni ne lève de collision (lot 2b). Les éléments « Planification » de PROG 14/14b relèvent du lot 6 et ne sont pas réalisés au lot 5.

#### Lot 1 — Modèle, calendrier, repos dans les occurrences

- **Domaine** :
  - `Program.ts` : réglage des périodes, repos, durée prescrite, phases, `endFixed`.
  - `ProgramStructure.ts` (nouveau) : types, validation (1 ≤ durée de repos < cadence ; compatibilité D-632), versions (T1).
  - `programCalendar.ts` (nouveau, pur) : placement des repos (calendrier § 2) ; fin calculée en inséré ; dates effectives des phases et fractions (P3, P4) ; transitions réelles (une reprise après un repos n'en est pas une) ; jours actifs ; calcul par version (T1) ; conséquence affichée dans la phrase de réglage.
  - `phaseMutations.ts` (nouveau, pur) : M1 à M8 (P5, A05, P6, A10, D-670, M7 selon P7, M8) et échéance ferme (option qui déplacerait la fin indisponible, raison fournie ; D-669 A01, D-670). Chaque mutation retourne la nouvelle version et ses conséquences, ou un refus motivé.
  - `programEditProjection.ts` (nouveau, pur) : projection T3, avec le point d'extension des bornes.
- **Occurrences** : T2.
- **Services** : `ProgramService` passe par T3 ; `setRoutineProgram` et toute écriture qui change des occurrences rafraîchissent les rappels après validation (ce n'est pas le cas aujourd'hui).
- **Persistance** : migration du lot 1 (T4) ; `SqliteProgramRepository`, `ProgramRepository`, `SqliteRoutineRepository` (champ `programRestDays`).

#### Lot 2 — Bornage strict des routines (D-635, D-669 A11)

- `ProgramService.ts`, `PlanningService.ts`, `programMembership.ts`, `programWindow.ts`.
- Bornes liées ou propres : un indicateur par borne. Une borne liée suit le programme ; une date propre ne bouge pas et l'incohérence est signalée.
- `OutsidePeriodDialog.tsx` devient « Ajuster les dates » / « Annuler » (O6), avec le nombre d'occurrences retirées (O1, B05). « Aucune séance dans le programme » : « Modifier les dates » / « Annuler » (B21).
- Dates bornées dans l'éditeur de planification, y compris depuis le Journal (O2, B13).
- Programme raccourci (B10, B11) : confirmation avec le nombre d'occurrences retirées, ou annulation (O1), dans la projection T3.
- Routines qui débordent déjà (A-E3) : non modifiées par la migration ; dialogue à la prochaine modification de la routine ou du programme. Aucune seconde routine (D-635).
- Détachement (B24) : bornes liées → propres ; un passage « À la transition de phase » devient Manuel au lot 5.

#### Lot 2b — Recouvrements (B14 à B16, B22, B23, O3)

- **Trois cas distincts** : recouvrement de périodes sans collision (information) ; collision effective (même séance de référence, même jour, O3) entre occurrences futures ; occurrences passées ou exécutées (historique, jamais présentées comme à résoudre).
- **Contrôle** à la création et à toute modification des dates, de la fréquence ou de la composition (B22, B23), dans la projection T3 ou celle de la planification.
- **« Garder les deux »** (B16) : acceptation mémorisée pour la paire d'occurrences (routine et clé de chacune, séance, date). Elle reste valable tant que les deux occurrences existent avec la même date et la même séance ; elle n'est pas présentée de nouveau ; elle tombe si l'une change, et la collision est alors réévaluée.
- Jamais de suppression ni de fusion automatique.
- Détail technique au plan propre du lot 2b.

#### Lot 3 — Écran du programme en plein écran (D-633, D-634, D-670, CE-PROG-02-C)

- Écran plein écran au gabarit de la composition : en-tête fixe (croix et titre), « Enregistrer » en bas, bouton « + » flottant. La route `app/program-sheet.tsx` passe en plein écran.
- Zone de contexte : nom, Début, Durée, Fin. Début et Fin ouvrent le calendrier natif ; Durée ouvre une roue native `@expo/ui` à deux colonnes (faisabilité à vérifier dans la documentation Expo v57 au plan du lot ; une difficulté n'autorise pas de remplacement, REWORK06). Durée et Fin se recalculent l'une l'autre.
- **Échéance ferme** (A-E2) : interrupteur dans les modales de sélection de la date de fin et de la durée ; astérisque ou symbole à côté de la fin ferme ; options qui la déplaceraient indisponibles avec leur raison. **Rendu exact attendu de Hermann** ; seule cette partie en dépend.
- **« Enregistrer »** (A-E1) : actif dès qu'une modification valide existe ; grisé si le brouillon est invalide ou identique ; en création, actif dès qu'il y a un nom.
- Phrase de réglage : un composant « Valeur modifiable » par valeur, avec la conséquence entre parenthèses ; « inséré » grisé s'il est incompatible.
- Phases : « Sans phase » ; ajout (désactivé avec invitation si trop court) ; suppression ; changement de durée (dialogue natif à deux choix, D-670) ; « Terminer la phase » (confirmation et choix dans la même fenêtre ; brouillon : A07).
- Bouton « + » : ajouter une phase, rattacher une routine (lot 2), planifier une séance (flux existant `/planning?programId`).
- Cartes de phase et de routine ; section Paliers « Aucun » jusqu'au lot 5.
- Marges D-634 sur cet écran (C21) ; autres écrans reportés.
- Fichiers : `src/features/programs/` (écran et composants), `programPresentation.ts`, `programPeriod.ts`, i18n.

#### Lot 4 — Plan du programme (D-633, D-672)

- Moteur pur `programPlanModel.ts` : périodes, colonnes et repos (par version, T1) ; barres de routine ; une marque par séance (états de l'Agenda D-599 ; séance supprimée en gris, hors des deux compteurs), y compris pour une séance posée à la main sur un jour de repos (AR-2, AR-3 ; D-672 complété), le jour restant un repos ; « réalisées » (séances complétées) et « prévues » ; durées prévue (qualifiée « ≈ », « ≥ ») et réalisée ; couleurs de la frise à la semaine.
- Trois vues : frise au jour (6 semaines), frise à la semaine (13 semaines), calendrier (un mois) ; composant sur mesure (chapitre 12).
- Navigation : flèches ou glissement horizontal, d'une semaine pour les deux frises et d'un mois pour le calendrier ; arrêt aux bornes, flèche grisée ; vue mémorisée par programme, hors brouillon ; sélection conservée au changement de vue, effacée si l'élément est supprimé ; pas de pincement.
- La sélection d'une phase ou d'une routine affiche sa carte (lot 3).

#### Lot 5 — Paliers, premier lot : paramètres d'exécution (D-629, D-633, D-668, D-669, D-671, CE-PROG-04)

Exigences du plan directeur ; un plan détaillé propre, soumis à revue, précède le code.

- **Données et matrice** (F07, D-671 § 2.2–2.6). Besoins, chacun avec sa donnée :

| Exigence | Besoin de donnée |
|---|---|
| Identité stable des paliers et des éléments suivis (§ 2.2) | Identifiant de palier ; paramètre suivi désigné par l'identifiant stable de l'élément de la séance et la clé du paramètre |
| Valeurs explicites par palier (§ 2.1, 2.6) | Valeur par palier et paramètre suivi ; « — » (absence) distincte d'une valeur |
| Référence d'époque des paliers passés (§ 2.4) | Valeurs de référence des paramètres suivis relevées à l'activation de chaque palier |
| Paramètre ajouté en cours (§ 2.4) | Date d'ajout ; paliers passés sans valeur (« — ») ; actif et futurs initialisés à la référence, à confirmer |
| Changement de référence signalé, ancienne et nouvelle (§ 2.6) | Dernière valeur de référence prise en compte, par paramètre suivi |
| Modification du palier actif tracée (§ 2.4) | Événement avec anciennes et nouvelles valeurs |
| Alignement explicite (§ 2.6) | Événement avec les valeurs alignées |
| Incompatibilité, exécution sans le paramètre (§ 2.5, 2.6, A-P3) | Événement lié à l'exécution, avec le paramètre écarté et la confirmation |

  Opérations de matrice : le premier palier copie la référence ; un nouveau palier copie le précédent ; ajout en fin, insertion, suppression ; pas de réorganisation libre ; palier actif et passés non supprimables ; valeurs passées en lecture seule ; référence non modifiable depuis la matrice ; aucune modification structurelle de la séance par palier.
- **Passage** (F06, D-668, D-669 A04 A09 A10, A-P1, A-P2) :
  - dérivation **pure et chronologique** des passages depuis le dernier passage enregistré jusqu'à aujourd'hui, à partir : de la nature et de ses changements datés (A-P2), du calendrier versionné (T1), des créneaux complétés (A-P1, A09), des passages manuels ;
  - chaque passage porte sa **date d'effet** (le jour où il a eu lieu) et, une fois enregistré, sa **date de constat** ; exemple : P1 le 01/10, transitions réelles les 08/10 et 15/10, réouverture le 18/10 → P2 en effet le 08/10, P3 en effet le 15/10, constatés le 18/10 ;
  - durée : le temps s'écoule pendant un repos intégré, il est suspendu pendant un repos inséré ; un passage qui échoit pendant un repos prend effet au premier jour actif (A04 ; plusieurs échéances dans un même repos : préalable P5-B) ; reprise de la même phase après repos : pas de passage (D-668) ; dernier palier conservé ;
  - **lecture sans écriture** : Agenda, Journal, écran du programme et `prepare` calculent le palier applicable sans rien enregistrer ni créer d'exécution ;
  - **consolidation** : les passages dérivés sont enregistrés aux seuls points d'écriture qui pourraient changer la dérivation — lancement d'une séance (`start`), modification de la nature, des paliers ou du calendrier, détachement, suppression des phases — dans la même transaction que cette écriture (T3). Idempotente : un passage est identifié par la routine et son rang de palier ; une consolidation concurrente ou répétée produit le même résultat, sans doublon ;
  - aucune tâche de fond.
- **Application** (F05, D-671 § 2.3, D-536). Flux : séance de référence + lien d'occurrence → résolution du contexte (lien explicite, sinon rattachement automatique existant, P5-A) → palier actif au lancement (réconciliation § 2.3 ; P5-A) → remplacement des seuls paramètres suivis → contrôle des incompatibilités → `createSessionSnapshot` → compilation → exécution existante. Le lien (routine, clé d'origine, rang de séance) est transmis à `prepare` et porté par la séance préparée ; `start` utilise ce lien, ce qui exclut un lancement pour une autre occurrence. La date effective et la séance sont résolues par le moteur d'occurrences, pas déduites de la clé. Le moteur générique d'exécution n'est pas modifié. Chemins et attendus :

| Chemin | Attendu |
|---|---|
| Séance depuis le catalogue, **aucune** occurrence éligible au rattachement automatique (D-553, RM-054b) | Référence seule, inchangé |
| Séance depuis le catalogue, rattachée automatiquement à un créneau d'une routine avec paliers | Rattachement résolu **avant** le figement, palier appliqué ; revalidé au départ (P5-A) |
| Toucher d'un rappel (`ReminderOpenGate`, `sessionId` seul) | Même chemin que le catalogue, règles existantes ; aucune nouvelle règle de sélection (P5-A) |
| Séance depuis l'Agenda | Palier actif au lancement (§ 2.3) |
| Rattrapage d'une occurrence passée | Palier actif au lancement (réconciliation § 2.3 ; Q5-2 confirmée par Hermann le 11/12/2026) ; la date de rattachement au calendrier n'est pas la date de résolution de la prescription |
| Parcours à plusieurs séances, préparation de l'aperçu (`ExecutionScreen` l.570) | Chaque séance préparée avec le même lien et son rang ; parcours non éligible au rattachement automatique (comportement existant) |
| Parcours commencé, séances restantes | Prescription de l'occurrence commencée conservée, sans la déduire de l'instantané de la première séance (P5-A) |
| Conditions changées entre l'aperçu et le départ | Nouvelle préparation selon les règles applicables, jamais un instantané incohérent (P5-A) |
| Écran « Avant la séance » | Aperçu identique à ce qui sera lancé |
| Reprise d'une exécution interrompue | Instantané enregistré relu, jamais reconstitué |
| Occurrence déjà commencée | Prescription de l'instantané conservée |
| Lien de `prepare` ≠ occurrence lancée | Impossible par construction ; test dédié |

- **Distance et GPS** (F08). Au lancement du lot 5 : relever sur `main` le référentiel des paramètres éligibles et les types disponibles. Éligibles : objectif en durée, en répétitions, en distance **si Distance est sur `main`** ; unité et mode d'exécution selon les contraintes existantes. Non éligibles : GPS, mode de mesure GPS/déclaratif, structure de la séance ; répétition et grille des séances au lot 6. Tests sur les types effectivement disponibles. Tout écart avec ce périmètre repasse en revue (V1.3).
- **Écrans** : matrice PROG 14 et paramètres suivis PROG 14b, sans la section Planification ; ligne « Paliers » de la planification ; section Paliers de la carte de routine ; palier dans le Journal (avec le passage manuel) et dans l'Agenda (sans action) ; flèches ▲ ▼ et « modifié ».

- **Préalables obligatoires au `PLAN_APPROVED` du lot 5** (R2-04, R2-05). Le plan détaillé du lot 5 n'est pas soumis à approbation tant que chacun n'est pas fermé, avec ses preuves. **Rien de ces mécanismes n'est développé au lot 1**, qui ne modifie aucun chemin d'exécution.
  - **P5-A — Contexte de lancement et prescription** (R2-04, F05 ; D-553, RM-054b, D-536 ; réconciliation § 2.3, § 2.4). Le plan du lot 5 doit fixer et prouver les points suivants.
    - **Rattachement automatique**. Aujourd'hui, une séance lancée sans origine ni chaîne est rattachée au moment de `start` par `planning.autoAttachment` (`ExecutionScreen.tsx` l.480–490 ; `PlanningService.ts` l.813–839). Ce rattachement porte sur un créneau autonome éligible de la même séance le jour du lancement, classé par proximité horaire puis ancienneté ; un parcours n'y est pas éligible. Le lot 5 le résout **avant** le figement (`prepare`, l.242), avec les mêmes règles, et le **revalide au départ**. Si le résultat change entre l'aperçu et le départ, la séance est préparée de nouveau selon les règles applicables. Le lien porté par la séance préparée ne doit pas empêcher un rattachement qui existe aujourd'hui.
    - **Quatre cas distingués** : séance réellement hors planification (aucune occurrence éligible), séance auto-rattachée, toucher d'un rappel (`ReminderOpenGate.tsx` l.14–30, `sessionId` seul, même chemin que le catalogue) et parcours non éligible au rattachement automatique. Aucune règle nouvelle de sélection de routine n'est créée pour un rappel. Un cas que les règles existantes ne couvrent pas est isolé comme question, pas tranché.
    - **Palier en rattrapage**. La réconciliation § 2.3 dit : « Le palier s'applique au lancement d'une séance » et « Les valeurs du palier actif remplacent celles de la référence ». La lecture relevée est donc : le palier actif au lancement, y compris pour une occurrence passée rattrapée. La date de l'occurrence sert au rattachement (programme, comptage), pas à la résolution de la prescription. **Confirmé** (Q5-2, Hermann, 11/12/2026 : « A, confirmé. Une séance rattrapée se lance avec le palier actif au moment du lancement. Un palier en durée progresse avec le temps ; celui qui veut lier la progression aux séances faites choisit un palier « après N séances », dont le compteur n'avance pas pour une séance manquée. »). En aucun cas un rattrapage n'est converti silencieusement en exécution d'un ancien palier.
    - **Occurrence commencée** : elle garde sa prescription (D-536, § 2.4). Pour un parcours commencé dont il reste des séances, le plan du lot 5 précise comment le contexte applicable (palier résolu au départ de l'occurrence) est conservé pour les séances restantes. Ces séances ne déduisent pas leur prescription de l'instantané de la première séance, et aucune prescription protégée n'est figée de nouveau.
    - **Reprise d'une exécution interrompue** : l'instantané enregistré est relu, jamais reconstitué (hypothèse à confirmer : la reprise ne passe pas par `prepare`).
    - **Critères de fermeture**, avec des tests nommés de niveaux S, É et i. Chaque critère porte sur un scénario :
      - catalogue sans occurrence éligible ;
      - catalogue avec rattachement automatique à une routine qui a des paliers ;
      - plusieurs créneaux concurrents (proximité, ancienneté) ;
      - rappel d'une séance autonome et rappel d'un parcours, selon l'existant ;
      - changement entre l'aperçu et le départ ;
      - rattrapage avant puis après une transition de palier ;
      - parcours commencé avant un changement de palier, puis séances suivantes ;
      - reprise d'un instantané enregistré.

      La séance de référence et le moteur générique d'exécution sont préservés.
  - **P5-B — Garanties temporelles du passage** (R2-05, F06 ; D-669 A04, A09 ; D-671 A-P2 ; D-668 ; réconciliation § 2.4 à 2.7 bis). Le plan du lot 5 doit fixer et prouver les points suivants.
    - **Plusieurs échéances dans un même repos** (A04 : « ne sautent aucune prescription silencieusement »). Il faut un exemple daté : palier en durée, repos intégré plus long que deux durées, application fermée pendant le repos. Il montre quel palier s'applique au premier jour actif et quels événements de passage sont enregistrés, avec leurs dates d'effet et de constat. **Arbitré** (Q5-3, Hermann, 11/12/2026 : « A. À la reprise, un seul palier, quel que soit le nombre d'échéances tombées pendant le repos ; le palier suivant compte ses N jours à partir de la reprise. Les paliers suivants sont décalés d'autant ; en repos intégré la fin du programme ne bouge pas, on peut donc finir sans atteindre le dernier palier : accepté, la progression suit l'entraînement réellement fait. »). Exemple à reprendre au plan du lot 5 : palier de 3 jours, repos intégré du 1er au 7, échéances du 2 et du 5 : un seul passage le 8, palier suivant le 11. [Révision 4 : question Q5-3 posée avant le plan du lot 5.]
    - **Changement de nature** (A-P2). Le palier actif reste actif, et le compteur de la nouvelle nature part de son activation. Un seuil déjà atteint au moment du changement ne crée **aucun passage daté avant le changement** : aucun passage historique n'est réécrit sous une nature qui n'était pas en vigueur. Les passages dérivés de l'ancienne nature sont consolidés **avant** la modification, dans la même transaction (T3). Le passage éventuellement dû sous la nouvelle nature prend effet au plus tôt à la date d'application du changement. Cette date est relevée dans les sources au plan du lot 5, ou isolée.
    - **Mutation du calendrier après des passages non encore constatés** : consolidation avant l'écriture de la nouvelle version. Les passages passés sont inchangés (T1 : les jours protégés gardent leur classement).
    - **Critères de fermeture** : cas de recette F06, C15 et A-P2 complétés (matrice) et associés au lot 5. A-P2, A04 et D-668 ne sont pas rouverts. Aucune tâche de fond n'est imposée.
  - **Q5-1 — Exception de repos et compteur « Après N séances »** (R2-02) : **close** par D-674 (Hermann, 11/12/2026 : « Comptage : une séance faite un jour de repos compte comme les autres, dans « réalisées / prévues » et pour le passage de palier « après N » »). Un créneau complété placé à la main sur un jour de repos compte (A09, A-P1). [Révision 4 : question posée avant le plan du lot 5.]

#### Lot 6 — Planification par palier (D-669 P1)

Répétition et grille des séances par palier : ancrage, exception incompatible, rang de rotation (réconciliation, § 2.9). Plan détaillé propre, soumis à revue après le lot 5.

**Hors périmètre (reports tracés) :**
- démarrage différé d'une routine (D-669 P3) ;
- retour à un palier antérieur (D-669 A08) ;
- continuer une routine hors du programme (D-671) ;
- étape 3 de la PR #464 (D-671) ;
- application de D-634 aux autres écrans ;
- repos ponctuel (AR-1, arbitré : reporté ; son point d'entrée reste à concevoir ; T1 et T2 l'accueilleront sans changement de modèle).

### MIGRATION / DONNÉES

Besoins et proposition de schéma, numérotation selon T4, à confirmer au plan de chaque lot.

| Lot | Table | Contenu | Données existantes |
|---|---|---|---|
| 1 | `programs` + | `end_fixed` (échéance ferme) | 0 : non ferme (D-669 A01 : une fin ferme est « identifiée explicitement ») |
| 1 | `programs` (conservé) | `end_date` reste stockée et recalculée (requêtes RM-275 inchangées) | inchangée |
| 1 | `program_calendar_versions` (nouvelle) | `id`, `program_id` (cascade), `effective_from`, `anchor_date` (S en vigueur à la création de la version, T1 Ancrage), réglage complet : mode (`SLIDING`/`CALENDAR`), longueur de période, durée prescrite, repos (durée, cadence, unité d'origine, intégré/inséré), phases (identifiant stable, position, nom, nombre de périodes, ajustement en jours) ; date de création | une version par programme, `effective_from` = début, `anchor_date` = début, `SLIDING`, 7 jours, durée = `end − start + 1`, sans repos ni phase |
| 2 | `routines` + | `start_linked`, `end_linked` | 1 si la borne égale celle du programme, sinon 0 |
| 2b | `routine_collision_acceptances` (nouvelle) | séance, date, routine et clé de chacune des deux occurrences, date d'acceptation | aucune ligne |
| 4 | `programs` + | `plan_view` (null, `DAY`, `WEEK`, `MONTH`) | null |
| 5 | à fixer au plan du lot 5 | besoins du tableau F07 ; règle de passage datée ; passages avec date d'effet et de constat, clé d'unicité (routine, rang) | aucune ligne |

**Contraintes :**
- L'objectif reste stocké ; il n'est plus affiché ni saisi.
- Aucune migration ne modifie des occurrences passées ou commencées, ni des exécutions, ni une migration déjà fusionnée.
- Routines qui débordent déjà : non modifiées (A-E3).
- Chaque migration est testée depuis la version précédente avec des données existantes, et la chaîne complète depuis 45 est rejouée avant fusion (T4).

### MATRICE DE COUVERTURE (F10)

Niveaux : **D** domaine pur (Jest) ; **B** base de données (Jest, `NodeSqliteDatabase.openInMemory`) ; **S** services (Jest) ; **É** écran (Jest, React Native Testing Library) ; **i** iPhone (Hermann). Preuve : fichier de test nommé dans le rapport du lot, ou recette iPhone tracée.

| Scénario / règle | Lot | Niveau | Attendu |
|---|---|---|---|
| E1 à E4 | 1 | D | Dates exactes des repos, fin et jours actifs du calendrier § 2 |
| D-631 A et B | 1 | D | 8 + 2 et 10 + 2 semaines |
| D-632 (28 j, 31 j, refus, 35 j) | 1 | D | Compatibilités et refus |
| M1, M2 (C02, C03) | 1 | D | Moitiés P5 ; désactivations A05 ; aucune durée nulle |
| M3, M4, M5 (C03) | 1 | D | P6 ; retour « Sans phase » (A10) ; phase passée ou en cours non supprimable |
| M6 (D-670) | 1 ; 3 | D ; É | Deux choix ; dernière phase sans question ; option grisée si la suivante ne peut céder |
| M7 (C10) | 1 ; 3 | D ; É | Calendaire : fin de semaine ; glissant : ce soir (P7) ; prescriptions commencées intactes |
| M8 (C05, C22) | 1 ; 3 | D ; É | Changement de mode refusé dès une occurrence passée **ou** commencée, même sans exécution |
| P1 | 1 ; 3 | D ; É | Inséré : Durée = entraînement, Fin calculée, conséquence affichée |
| P2 | 1 | D | Repos tronqué à la fin en intégré |
| P3, P4 (C04) | 1 | D | Fractions calculées, non saisissables ; première semaine partielle |
| P5, P6, P7 | 1 | D | Voir M1–M7 |
| P8 (C09) | 1 | D ; B | Effet à partir de demain ; journée en cours intacte |
| P9 | 1 ; 3 | D ; É | Conversion jours ↔ semaines seulement pour un multiple de 7, sans arrondi |
| C01 | 3 | É ; i | Programme sans phase ni repos ; annulation sans écriture |
| C06, C07, C08 | 1 | D | Premier repos, périodicité, A03, repos à une transition. C08 (R3-01) : intégré, repos dans la bande de la phase qui commence et consommé, E = J10 dans l'exemple de T1 ; inséré, repos hors phase, B commence au premier jour actif suivant, E = J12 ; date de début de bande distincte du premier jour actif de la phase ; aucun passage de palier daté par T1 |
| C11, A-E2 | 1 ; 3 | D ; É ; i | Échéance ferme : option indisponible et raison ; aucune prolongation silencieuse ; rendu validé séparément |
| C12, A07 | 3 | É | Brouillon : Enregistrer ou Annuler avant « Terminer la phase » |
| C13, B01–B13, B17–B21, B24 | 2 | S ; É ; i | D-635 ; B10, B11, B13 testés comme règles validées (A11) |
| B06, B07 | 2 | S | Non-régression : aucune seconde routine créée |
| B14–B16, B22, B23 | 2b | S ; i | Information, collision, « Garder les deux » mémorisé, réévaluation après changement |
| B20 | 2 ; 5 | S | Bornes avec paliers : paliers non atteints conservés, pas de recalcul rétroactif |
| B24 | 2 ; 5 | S | Détachement : bornes propres (lot 2) ; transition → Manuel (lot 5) |
| C14 | 5 | D | Une transition réelle = un palier ; pas de passage à la sortie d'un repos ; dernier conservé ; valeurs identiques |
| C15 | 5 | D | A04 : échéance pendant repos, date d'effet au premier jour actif ; **plusieurs échéances dans un même repos** avec l'application fermée : exemple daté, aucune prescription sautée silencieusement, événements et dates d'effet et de constat (P5-B, Q5-3) |
| C16, A-P1 | 5 | D ; S | Parcours : créneau complété seulement si toutes ses séances le sont ; partiel, arrêté, supprimé non comptés |
| C17 | 5 | D ; S ; É | Référence modifiée : changement signalé, alignement explicite, incompatibilité, historique et référence d'époque |
| C18 | 6 | — | Plan du lot 6 |
| C19, A10 | 5 | D ; S | Détachement et suppression des phases : Manuel ; retour arrière reporté |
| C20, D-672 | 4 | D ; É ; i | Une marque par séance ; supprimée en gris hors compteurs ; partielle, arrêtée, non terminée ; semaine entièrement en repos, et semaine entièrement en repos portant une séance posée à la main (R2-02c) ; semaine en cours et à venir ; durées qualifiées et réelles ; vue mémorisée prioritaire ; période initiale ; plages 6/13 semaines ; pas d'une semaine (frises) et d'un mois (calendrier) ; bornes ; sélection conservée puis effacée après suppression |
| C21 | 3 | i | Premier et dernier éléments visibles et touchables hors des zones d'action |
| A-E1 | 3 | É | « Enregistrer » selon brouillon valide, invalide, identique, création |
| A-E3 | 2 | B ; S | Migration sans correction ; dialogue à la modification suivante |
| A-P2 | 5 | D | Changement de nature : palier actif conservé, compteur depuis son activation, transitions postérieures seules ; seuil déjà atteint au changement : aucun passage daté avant le changement ; passages de l'ancienne nature consolidés avant la modification (P5-B) |
| A-P3 | 5 | S ; É | Élément supprimé : signalement, confirmation, trace |
| F01 | 1 | D ; B | Repos 2 j / 10 j semaines 1–5 puis 3 j / 14 j : semaines 1–5 restituées à l'identique après réouverture, occurrences non exécutées comprises ; ajout, modification, suppression d'un repos ; modification de phase ; invariant de préfixe sur suites de mutations |
| R2-01a | 1 | D | Exemple de R2 : 10 jours actifs prescrits, inséré, aucun repos au départ ; à J5, repos de 2 j tous les 5 j, avec effet à J6. Attendu : J1–J8 actifs, J9–J10 en repos, J11–J12 actifs, fin J12, 10 jours actifs. Le calcul « nouvelle version depuis S » (fin J16) est refusé par le test |
| R2-01b | 1 | D | Cas inverse, **suppression** : 10 jours actifs prescrits, inséré, repos de 2 j tous les 5 j dès le départ (repos J4–J5, J9–J10, J14–J15, fin J16) ; à J7, suppression du repos, avec effet à J8. Attendu : J4–J5 restent en repos, J8–J12 sont actifs, fin J12, 10 jours actifs. Une fin à J10 ne donnerait que 8 jours actifs |
| R2-01c | 1 | D | **Modification** : même départ que R2-01b ; à J7, le repos passe à 1 j tous les 5 j, avec effet à J8. Attendu : J4–J5 restent en repos, J10 est en repos, fin J13, 10 jours actifs. Une fin à J12 ne donnerait que 9 jours actifs |
| R2-01d | 1 | D | **Phase active** : périodes glissantes de 5 j, inséré, 20 jours actifs, phases A et B de 2 périodes chacune, sans repos ; à J7, pendant la phase A, ajout d'un repos de 2 j tous les 5 j, avec effet à J8. Attendu : J9–J10 en repos, A se termine à J12 (10 jours actifs), B commence à J13, J14–J15, J19–J20 et J24–J25 en repos, fin J28, 20 jours actifs. Préfixe J1–J7 identique |
| R2-01e | 1 | D | **Bornes du programme** : intégré, 20 j, périodes glissantes de 5 j, A (J1–J10) et B (J11–J20), repos de 2 j tous les 7 j (J6–J7, J13–J14, J20 tronqué selon P2) ; à J12, la fin est reportée à J30. Attendu : transition A→B inchangée à J11 ; B étendue jusqu'à J30 (fraction finale) ; repos J20–J21 complet et J27–J28 ajouté ; préfixe identique. Début changé avant le démarrage : version remplacée, ancrage = nouveau S. Ancrage historique : un jour passé n'est jamais reclassé avec le S courant |
| R2-01f | 1 | D | **Trois dates** : pour P8, M3, M6, M7 calendaire et glissant, la projection est identique jusqu'à la date d'effet observable de l'opération ; M6 qui raccourcirait la phase en cours sous sa consommation est refusé ; aucune opération n'est datée par P8 si sa règle est autre. M4 : retour à « Sans phase » à l'enregistrement, sur les jours futurs, phases des jours protégés conservées. M5 : refus avec sa raison. M1, M2 après démarrage et M8 sans occurrence passée ni commencée : aucun refus ajouté par le lot 1 (R3-01) |
| F02 | 1 | D ; S | Récurrence normale ; occurrence déplacée à la main vers un repos (rendue, rappelée, comptée) et hors d'un repos ; repos créé après un déplacement (occurrence conservée) ; créneau ajouté à la main sur un repos, et repos créé après l'ajout (rendu) ; commencée ; traces ; rotation x/n inchangée ; rappels ; Agenda, Journal, Semaine, Plan et statistiques cohérents ; routines sans programme identiques |
| R2-02a | 1 | D ; S | **Priorité du filtre** (révision 5, D-674) : commencée > placée ou modifiée à la main > générée > trace. Changement d'heure seul, puis repos créé sur ce jour : rendue. Séance ramenée sur sa date et son heure prévues, puis repos créé sur ce jour : rendue (marque conservée). Séance ramenée sur son jour d'origine déjà en repos : rendue (Q1-1). Séances ou rappel modifiés seuls : générée, retirée en intégré. Trace sur un jour protégé : rendue. Trace future d'un jour devenu repos intégré : non rendue, puis revenue si le repos est retiré. Rang x/n inchangé ; créneau ajouté sans rang |
| D674-a | 1 | D ; S | **Intégré** : créneaux générés sur un repos retirés ; même suite que sans repos sur les jours actifs ; repos retiré : créneaux revenus |
| D674-b | 1 | D ; S | **Inséré, décalage** (propriétés) : même suite de créneaux générés, même ordre, aucun perdu, aucun sur un repos ; chaque repos décale les suivants de sa durée ; fin du programme reculée d'autant. Glissant, routine du lundi, repos de 2 jours : jour de semaine changé après le repos (accepté). Calendaire : jours de semaine conservés. Repos ajouté en cours : seuls les créneaux à partir de demain décalés ; jours protégés, occurrences commencées, exceptions et liens d'exécution conservés (identité fixée au plan du lot 1) |
| D674-c | 1 | D ; S | **Modifiée à la main** : date ou heure modifiée, puis repos ajouté ou déplacé sur ce jour : rendue, rappel selon les règles existantes, comptée |
| D674-d | 1 | D ; S | **Créée à la main** : créneau ajouté dans le Plan sur un repos : rendu ; « + Planifier une séance » sur un repos : première séance rendue, séances suivantes générées (retirées en intégré, décalées en inséré) |
| D674-e | 1 | D ; S | **Modification globale** d'une routine : séance modifiée à la main gardée à sa date, même sur un repos ; séances générées recalculées selon le mode |
| R2-02b | 1 | S | **Rappels** : exception sur un repos avec rappel actif (rappel planifié) ; avec rappel désactivé (aucun) ; sans autorisation (aucun) ; occurrence ordinaire filtrée (aucun) ; repos créé après un déplacement ou un ajout (rappel conservé). Aucun filtre de repos dans `ReminderScheduler` |
| R2-02c | 1 ; 4 | S ; D ; É | **Comptage et marques** : un jour ou une semaine entièrement en repos avec une exception : marque de la séance, « prévues » et « réalisées » comptent cette séance, le jour reste un repos. Parcours déplacé sur un repos : une marque par séance. La progression des paliers relève de Q5-1, au lot 5 |
| F03 | 1 à 5 | B | Chaîne rejouée depuis 45 ; numéro consigné ; aucune migration fusionnée réécrite |
| F04 | 1 ; 2 ; 3 | S | Annulation sans écriture (brouillon ordinaire) et annulation compensatoire distinguées (R2-03c) ; échec simulé en milieu de transaction sans mutation partielle ; raccourcissement confirmé ; succès cohérent (programme, bornes, occurrences, rappels) ; D-536 |
| R2-03a | 1 | B ; S | **Concurrence, deux ordres** (R3-03), exercés par un ordonnancement contrôlé des deux écritures, pas seulement par la présence d'un verrou. (1) Démarrage validé entre la projection et la transaction : empreinte divergente, `ROLLBACK`, aucune écriture, nouvelle projection. (2) Édition validée d'abord, qui retire l'occurrence, puis lancement préparé avant l'édition : aucune exécution créée ni liée, occurrence toujours retirée, Agenda rechargé ; même scénario sans retrait : lancement inchangé. (3) Lancement pendant la transaction : attente ou `SQLITE_BUSY`, puis cas (2). (4) Dépendance modifiée pendant la confirmation (récurrence, exclusion, routine rattachée) : empreinte divergente. Aucune transaction ouverte pendant un dialogue. Aucun test ne modifie la journée en cours |
| R2-03b | 1 | B ; S | **Rollback** : échec simulé après plusieurs écritures, état de la base identique à l'état initial, brouillon conservé |
| R2-03c | 1 ; 3 | S ; É | **Annulation** : brouillon ordinaire sans aucune écriture ; « + Planifier une séance » sur un programme nouveau puis Annuler : routines et programme provisoires supprimés par `discardModalWork`, aucune donnée ni rappel orphelin, historique protégé |
| F05 | 5 | S ; i | Tous les chemins du lot 5 et les critères de P5-A ; palier appliqué depuis l'Agenda sur iPhone |
| F06 | 5 | D ; S | Transitions non observées ; échéance pendant repos ; reprise sans transition ; lectures répétées sans écriture ; consolidations concurrentes sans doublon ; dernier palier ; changement de règle ; redémarrage |
| REWORK06 | 3 ; 4 | É ; i | Calendrier natif, roue `@expo/ui`, dialogues natifs, sans repli personnalisé |
| Non-régression | 1 à 5 | D ; S | Routines sans programme, rotation, exceptions, rattrapage, rappels identiques |

**Sur iPhone** (Jest ne les remplace pas) : rendu plein écran ; roue et calendrier natifs ; marges D-634 ; glissement des frises et du calendrier ; programme long et dense ; rappels réellement replanifiés après un repos ; palier appliqué à une séance lancée depuis l'Agenda.

### RISQUES / EFFETS DE BORD

- **Moteur d'occurrences** partagé (Agenda, Journal, Semaine, Plan, rappels, statistiques) : règle unique (T2) et non-régression obligatoire.
- **Coût du calendrier versionné** : calcul par version à chaque lecture ; mettre en cache les intervalles de repos par programme au chargement.
- **Migrations** : chaîne concurrente 46–49 ; protocole T4.
- **Transaction** : les dépôts actuels écrivent hors transaction ; leur variante transactionnelle doit couvrir toutes les écritures du lot, sinon le lot n'est pas conforme à T3. La transaction actuelle commence par un `BEGIN` différé sur une nouvelle connexion, en WAL : le verrou d'écriture doit être pris avant le contrôle décisif (T3, étape 5) ; un lancement concurrent peut rencontrer `SQLITE_BUSY` (à traiter au plan du lot 1).
- **Paramètres d'exécution** : chevauchement avec Distance ; contrôle F08.
- **Évaluation paresseuse** : les rappels ne portent pas le palier (ils ne montrent pas les paramètres) ; à vérifier sur iPhone.
- **Plan sur mesure** : performance d'un long programme en frise au jour ; virtualisation par plage.
- **Remplacement de la feuille** : préserver la confirmation de raccourcissement, l'annulation (`discardModalWork`), le consentement douleur et la suppression du programme.

### PRESERVE / CHANGE / FORBIDDEN

| Élément | Statut |
|---|---|
| Catalogue des programmes (CE-PROG-01, 03), duplication, suppression | PRESERVE |
| Suivi de la douleur et consentement (D-577) | PRESERVE |
| Identité des routines et des occurrences historiques (clés d'origine) | PRESERVE |
| Occurrences, rappels et planification des routines sans programme ; rotation x/n ; exceptions ; rattrapage sur 10 jours | PRESERVE |
| Séance de référence et paramètres non suivis | PRESERVE |
| Lancement libre hors routine (séance réellement hors planification) | PRESERVE |
| Rattachement automatique d'une séance lancée hors Agenda (D-553, RM-054b) : règles de choix inchangées, parcours non éligible | PRESERVE (raccordé au palier au lot 5, P5-A) |
| Règles de rappel existantes (réglage, autorisation) ; aucun rappel inconditionnel | PRESERVE |
| Reprise d'une exécution depuis son instantané | PRESERVE |
| `executions.program_id` (D-574) ; protection du passé (D-536) ; instantané figé au lancement | PRESERVE |
| Annulation compensatoire `discardModalWork` des routines créées depuis l'écran | PRESERVE |
| Écran de planification d'une routine | PRESERVE, sauf bornes de dates (lot 2) et ligne « Paliers » (lot 5) |
| Écran du programme (feuille, Dates / Durée, ligne d'information) | CHANGE (lot 3) |
| Dialogue hors période Garder / Supprimer / Annuler | CHANGE (lot 2) |
| Écritures du programme : transaction unique | CHANGE (lot 1, T3) |
| Calendrier du programme versionné | CHANGE (lot 1, T1) |
| Vue du plan mémorisée hors brouillon | CHANGE (lot 4) |
| Résolution de la prescription avant l'instantané | CHANGE (lot 5) |
| Objectif du programme | CHANGE : stocké, plus affiché ni saisi |
| Remplacer une primitive native (calendrier, roue, dialogue) par un composant maison sans arbitrage | FORBIDDEN |
| Modifier une occurrence passée ou commencée, une exécution, ou le passé du calendrier | FORBIDDEN |
| Segmentation automatique ou création d'une seconde routine | FORBIDDEN |
| Phases parallèles ou chevauchantes | FORBIDDEN |
| Retour de la modale D-631 | FORBIDDEN |
| Choix d'un jour de référence des semaines calendaires | FORBIDDEN |
| Pincement pour changer de vue | FORBIDDEN |
| Fin manuelle comme paramètre de phase (l'action « Terminer la phase » reste) | FORBIDDEN |
| Confirmation des passages automatiques de palier | FORBIDDEN |
| Borne de routine liée à une phase | FORBIDDEN |
| Modification structurelle de la séance par palier | FORBIDDEN |
| Anticiper le lot 6 ou un report (P3, A08, continuer hors programme, repos ponctuel) | FORBIDDEN |
| Tâche de fond pour les paliers ; création d'exécution à la lecture | FORBIDDEN |

Le plan détaillé de chaque lot reprend ses lignes ; son rapport démontre la conservation de chaque PRESERVE.

### AMBIGUÏTÉS

**Arbitrées** par Hermann le 10/12/2026 (« AE2- à intégrer des à présent. […] Pour le reste, c'est validé » ; « D635 est juste » ; « Non par un interrupteur visible à l'écran, ou plutôt dans les modales de sélection de date de fin et de durée, et une astérisque ou un symbole pour le mentionner. Je regarde ça dans une autre session. ») et consolidées dans les documents normatifs :

| ID | Décision | Consolidée dans |
|---|---|---|
| A-E1 | « Enregistrer » actif dès qu'une modification valide existe ; grisé si invalide ou identique ; en création, dès qu'il y a un nom | CE-PROG-02-C |
| A-E2 | Échéance ferme : interrupteur dans les modales de date de fin et de durée ; astérisque ou symbole ; option qui la déplace indisponible et expliquée. Rendu exact attendu de Hermann (lot 3 seulement) | D-669 A01, CE-PROG-02-C |
| A-E3 | D-635 inchangé ; routines débordantes non modifiées par la migration ; dialogue à la modification suivante | Bornage § 1 |
| A-P1 | Créneau à plusieurs séances complété quand toutes le sont | D-671, réconciliation § 2.7 bis |
| A-P2 | Changement de nature permis ; palier actif conservé ; compteur depuis son activation ; transitions postérieures seules | D-671, réconciliation § 2.7 bis |
| A-P3 | Élément supprimé : incompatibilité signalée ; exécution sans le paramètre confirmée et tracée | D-671, réconciliation § 2.7 bis |

**Arbitrées ensuite** (Hermann, 10/12/2026 : « 1. Ok. » ; Hermann, 10/12/2026 : « 2. Ko. Je propose qu'une séance déplacée à la main puisse être posée sur un repos. ») :

| ID | Décision | Consolidée dans |
|---|---|---|
| AR-1 | Repos ponctuel reporté à une évolution ultérieure ; point d'entrée à concevoir | Registre, D-630 |
| AR-2 | Une séance déplacée à la main peut être posée sur un jour de repos ; elle y reste rendue, rappelée et comptée, y compris quand le repos est créé après le déplacement. Une séance non déplacée n'apparaît pas pendant un repos | Registre, D-630 ; calendrier § 1 |
| AR-3 | Un créneau ajouté à la main (Plan, D-554) suit la même règle qu'une séance déplacée à la main : rendu, rappelé et compté sur un jour de repos, y compris si le repos est créé après l'ajout. Hermann, 10/12/2026, à la question « Un créneau ajouté à la main dans le Plan sur un jour de repos […] suit-il la même règle qu'une séance déplacée à la main ? » : « Oui. » | Registre, D-630 ; calendrier § 1 |

**Arbitrée pour le lot 1** (révision 4, R3-02). Hermann, 11/12/2026, à la question « Vous avez déplacé une séance du lundi au mardi. Ensuite, le lundi devient un repos. Vous ramenez maintenant la séance sur le lundi. Que se passe-t-il ? A : c'est une annulation du déplacement […] B : c'est un placement volontaire sur un repos, comme le permet AR-2 […] » : « B ».

| ID | Décision | Consolidée dans |
|---|---|---|
| Q1-1 | Une séance déplacée à la main, ramenée sur son jour d'origine alors que ce jour est **déjà un repos**, est un placement volontaire sur un repos (AR-2) : elle apparaît, rappelée selon les règles existantes et comptée, comme une séance déplacée. Le lot 1 enregistre une marque minimale de ce placement. Ramenée sur son jour d'origine encore actif, elle suit de nouveau la routine (annulation du déplacement), y compris si un repos est créé ensuite. [Généralisé le 11/12/2026 par D-674 B2 : toute modification à la main de la date ou de l'heure fait de la séance une séance placée à la main, qui reste un jour de repos, y compris si le repos est créé ensuite ; la seconde phrase est remplacée.] | Registre, D-630 ; calendrier § 1 ; D-674 (branche documentaire) |

**Encore nécessaires pour le lot 1** : aucune.

**Questions isolées, sans effet sur le lot 1** (révision 3, contre-revue R2) :

| ID | Question | Avant | Source |
|---|---|---|---|
| Q5-1 | [Close le 11/12/2026 par D-674 : une séance placée à la main un jour de repos et complétée compte pour « après N ».] Un créneau complété posé à la main sur un jour de repos (AR-2, AR-3) compte-t-il comme créneau complété pour « Après N séances » (A09, A-P1), malgré A04 (« Les compteurs de séances ne progressent pas pendant un repos ») ? | Plan du lot 5 | R2-02 |
| Q5-2 | **Arbitrée** (Hermann, 11/12/2026, A) : une séance rattrapée se lance avec le palier actif au lancement. [Question d'origine : palier d'une occurrence passée rattrapée.] | Plan du lot 5 | R2-04 |
| Q5-3 | **Arbitrée** (Hermann, 11/12/2026, A) : à la reprise, un seul passage, quel que soit le nombre d'échéances tombées pendant le repos ; le palier suivant compte sa durée à partir de la reprise ; les suivants sont décalés ; en intégré, le programme peut finir avant le dernier palier. [Question d'origine : un passage par échéance ou un seul par reprise.] | Plan du lot 5 | R2-05 |
| Q3-1 | **Arbitrée** (Hermann, 11/12/2026, B) : changer la date de début après le démarrage recale tout l'avenir (repos, phases, fin selon D-673) sur le nouveau début ; le passé est inchangé ; l'écart irrégulier au raccord est accepté. [Corrigée le 12/12/2026 par D-690 pour les repos : calés sur la date du premier repos, ils ne suivent plus le début ; phases et fin inchangées.] [Question d'origine : ancrage des versions futures.] | Plan du lot 3 | R2-01 |

Ces questions ne rouvrent aucun arbitrage. Elles seront présentées à Hermann avant le lot concerné, si elles sont confirmées. [11/12/2026 : Q5-1 close par D-674 ; Q5-2, Q5-3 et Q3-1 arbitrées par Hermann.]

### STATUT

`PLAN_READY_FOR_REVIEW`

---

## Texte proposé pour les Issues (non créées)

> **PROG-PPR — Programmes : phases, repos, bornage, écran, plan, paliers**
>
> **Sources** : D-628 à D-635 et D-668 à D-672 ; calendrier ; bornage ; réconciliation des paliers ; CE-PROG-02-C ; CE-PROG-04 ; Figma PROG 13, 14, 14b, 16 à 21.
>
> **Lots** : 1 modèle et calendrier ; 2 bornage (2b recouvrements) ; 3 écran plein écran ; 4 plan ; 5 paliers (paramètres d'exécution) ; 6 planification par palier.
>
> **Critères** : matrice de couverture du plan ; aucune régression des routines sans programme ; rendu des lots 3 à 5 validé sur iPhone par Hermann ; une autorisation `PLAN_APPROVED` par lot.

## Contexte proposé pour l'autorisation du lot 1 (R3 § 7, rien n'est créé)

Préparé pour la future autorisation ; il ne vaut pas autorisation. Rien n'est créé sur GitHub, aucune branche de développement n'est ouverte.

| Champ | Proposition | Preuve |
|---|---|---|
| Issue | Aucune Issue PROG-PPR n'existe. À créer à l'autorisation, avec le texte proposé ci-dessus restreint au lot 1 | `gh issue list --state open`, lecture seule, 11/12/2026 |
| Tranche `Txx-Sxx` | À désigner par l'orchestrateur à la création de l'Issue ; aucun numéro n'est inventé ici. Désignation interne : PROG-PPR lot 1 | — |
| Baseline | `main` = `a8f26feb5e06899daf72fdf7cc95ed5a748353a3`, à revérifier au moment de l'autorisation. Branche du lot créée depuis cette `main`, pas depuis la branche du plan | `git fetch --all --prune`, 11/12/2026 |
| Mode | **LOCAL** proposé : le lot 1 se vérifie par Jest et des migrations sur base en mémoire, sans appareil ; les worktrees sont locaux. Le comportement `SQLITE_BUSY` sur connexions réelles se vérifie aussi en local. CLOUD possible, non nécessaire | — |
| Écrivain unique | Une seule session Claude Code, dans un worktree dédié au lot 1, distinct de ce worktree de plan et de `C:\Dev\Application-routine` (spike Distance, non touché). Verrou `ai-orchestration-writer.lock` acquis avant toute écriture | Protocole V1.3, mode LOCAL |
| T4 actualisé | `main` à 45. Chaîne 46 → 49 inchangée, empreintes identiques : 046 `aafe3478` (8 branches), 047 `ee5303e0`, 048 `a5443da2`, 049 `fa7ab321` (6 branches : `diag/tiroir-parametres-avances`, `diag/tiroir-suivi-surface-20261209`, `docs/analyse-soubresaut-composition-20261210`, `feat/formats-presentation-champs`, `recette/agenda-axe-20261124`, `spike/e4-reanimated-deplacement`) ; 46 seul sur les deux `claude/*`. Aucune version au-delà de 49. `feat/distance-lot-1-socle-exercice-libre` n'existe plus sur `origin` ; la branche Distance locale n'est ni inventoriée ni certifiée. Numéro de la migration du lot 1 non fixé : 50 si la chaîne 46–49 est intégrée avant, sinon ordre à fixer avec Hermann (T4, étape 2). Inventaire refait au codage et avant fusion | `git for-each-ref` et `git ls-tree` sur toutes les branches distantes, 11/12/2026 |
| Préalables | `PLAN_APPROVED` du plan directeur, après revue du delta de la révision 5 ; D-673 et D-674 accessibles dans la documentation de la branche du lot (décision de Hermann, aucune fusion faite) ; plan détaillé du lot 1 revu et approuvé : prise du verrou, `SQLITE_BUSY`, point de contrôle du lancement, forme de l'état consommé, décalage en inséré (identité des occurrences, migration), marques de modification et de création manuelles (D-674 B2, B3), échéance ferme selon D-673 | — |

Aucune autorisation n'est préparée pour les lots suivants.

## Constats, preuves, hypothèses

- **Preuves** :
  - code lu sur `a8f26feb` : `occurrences.ts` (l.32–35, 156–255), `ProgramService.ts` (l.131–248), `Database.ts` l.14, `ExpoDatabase.ts` l.39–58, `SqliteCatalogueRegistry.ts` (transactions), `PlanningService.ts` (chargement des routines), `ReminderScheduler.ts` (l.48, 96), `ExecutionService.ts` l.213–227, `ExecutionScreen.tsx` l.242, 490, 570 ;
  - inventaire des migrations : `git fetch` puis lecture de `constants.ts` et `migrations/` sur toutes les branches distantes ; empreintes Git identiques des fichiers 046 à 049 ;
  - rapport de revue `bb47054f` lu en entier ;
  - révision 3 : rapport R2 (`af9b4412`) lu en entier ; code relu sur `a8f26feb` : `occurrences.ts` l.147–153, 160–200, 223–254 ; `PlanningService.ts` l.272–292 (date enregistrée aussi pour un changement d'heure), l.699–705 (`deleteRoutine`), l.813–839 (`autoAttachment`) ; `ExpoDatabase.ts` l.39–71 (nouvelle connexion, `BEGIN` différé ; WAL selon `initializeDatabase.test.ts`) ; `ExecutionScreen.tsx` l.480–490 ; `ProgramService.ts` l.239–248 ; normes relues : calendrier § 1–7, registre D-630, D-633, D-635, D-669, D-671, D-672, ch. 10 l.2846 et 2852, CE-PROG-02-C, réconciliation § 2.3–2.7 bis ; recherche ciblée des interdictions générales de séance pendant un repos dans `docs/` (ch. 05, 08, 09, 12, DSF Programmes, PRODUCT : aucune autre formulation concernée).
- **Hypothèses non démontrées** :
  - performance du calcul par version et du plan sur un programme long ;
  - roue `@expo/ui` à deux colonnes en plein écran (documentation Expo v57, au lot 3) ;
  - la reprise d'une exécution interrompue ne passe pas par `prepare` : à confirmer au plan du lot 5 ;
  - [levée en révision 4 : rafraîchissement des rappels par `PlanningService.written` après `deleteRoutine`, vérifié directement, voir T3 Annuler] ;
  - comportement d'un lancement concurrent d'une transaction d'édition (attente ou `SQLITE_BUSY`) : à vérifier au plan du lot 1 ;
  - exemples R2-01a à R2-01f et exemple de contrôle C08 (révision 4) : calculs arithmétiques à la main, pas des tests exécutés ;
  - point de contrôle de l'admissibilité au lancement dans la transaction de `SqliteExecutionRepository.create` : proposé, à confirmer au plan du lot 1.
- **Modifications réalisées** (révision 5, complément, 11/12/2026, arbitrages Q5-2, Q5-3, Q3-1) : ce rapport (T1 Ancrage, lots 3 et 5, lot 5 P5-A et P5-B, chemins, ambiguïtés) ; registre D-669 A04 (Q5-3) et D-633 (Q3-1) ; calendrier § 5 (Q3-1) et § 6 (Q5-3) ; réconciliation § 2.3 (Q5-2) : annotations datées, textes d'origine conservés. Classe B.
- **Modifications réalisées** (révision 5, 11/12/2026, D-674 et D-673) :
  - ce rapport seulement : mission ; section « Intégration de D-674 et D-673 » ; T1 (Inséré, séances décalées) ; T2 (règle D-674, séances générées selon le mode, priorité, reconnaissance de la modification manuelle, rang, rappels, comptage) ; lots 1, 3 et 5 (préconditions) ; lot 5 (Q5-1 close) ; matrice R2-02a et D674-a à D674-e ; ambiguïtés (Q5-1, Q1-1) ; contexte du lot 1 ;
  - aucune norme modifiée sur cette branche : D-673 et D-674 restent sur leur branche documentaire, non fusionnée (instruction de Hermann) ; les annotations AR-2 et Q1-1 de cette branche sont compatibles avec D-674 et seront rapprochées à l'intégration documentaire.
- **Modifications réalisées** (révision 4, 11/12/2026, constats R3-01 à R3-03) :
  - ce rapport seulement : mission ; tableau de réponse R3 ; T1 (durée d'une phase, fin d'une phase, attribution, consommation et passage de palier distingués, exemple C08, invariant des phases, refus limités aux sources, M1, M2, M4, M5, M8 dans la table des dates) ; T2 (retour au jour d'origine, Q1-1) ; T3 (empreinte, concurrence symétrique, rafraîchissement par `written` vérifié) ; précondition du lot 1 ; matrice C08, R2-01f, R2-02a, R2-03a ; ambiguïtés (Q1-1) ; contexte d'autorisation du lot 1 ;
  - R3-01 et R3-03 : choix techniques (classe D), aucune norme modifiée ;
  - R3-02 : Q1-1 arbitrée par Hermann le 11/12/2026 (« B ») ; registre D-630 et calendrier § 1 annotés (annotation datée, textes d'origine conservés) ; T2, matrice R2-02a, ambiguïtés, précondition du lot 1 et contexte d'autorisation mis à jour.
- **Modifications réalisées** (révision 3, 11/12/2026, constats R2-01 à R2-06) :
  - ce rapport : tableau de réponse R2 ; T1 (trois dates, marche chronologique, invariants de durée et de phases, ancrage par version, périmètre du versionnement) ; T2 (priorité du filtre, critère du déplacement, rappels, comptage) ; T3 (empreinte, contrôle dans la transaction, concurrence, deux annulations) ; lot 4 (marque des exceptions) ; lot 5 (chemins, préalables P5-A et P5-B, Q5-1) ; table des lots (préconditions des lots 3 et 5) ; migration (`anchor_date`) ; matrice (R2-01a à R2-03c, C15, C20, A-P2, F04, F05) ; PRESERVE ; risques ; questions isolées Q5-1 à Q5-3 et Q3-1 ;
  - registre : D-630 (troisième puce), D-633 (« Aucune séance pendant un repos »), D-669 A04 (compteurs, Q5-1), D-669 A01 (R2-06), D-672 (marque d'un repos, semaine entièrement en repos) : annotations datées, textes d'origine conservés ;
  - chapitre 10 : l.2846 et l.2852, annotations datées ;
  - chapitre 13, CE-PROG-02-C : « repos sans marque », annotation datée ;
  - calendrier § 6 : « aucun créneau pendant un repos », annotation datée.
- **Modifications réalisées** (révision 2) :
  - ce rapport, réécrit (la ligne de titre abîmée par le commit `f25fbec6` est corrigée) ;
  - registre, D-669 A01 : marquage de l'échéance ferme et valeur des programmes existants ;
  - registre, D-671 : A-P1 à A-P3 ;
  - chapitre 13, CE-PROG-02-C : « Enregistrer » et échéance ferme (texte « à compléter » barré et annoté) ;
  - bornage § 1 : A-E3 ;
  - réconciliation § 2.7 bis : A-P1 à A-P3 ;
  - registre, D-630, et calendrier § 1 : AR-1 (repos ponctuel reporté), AR-2 (séance déplacée à la main sur un repos) et AR-3 (créneau ajouté à la main).
- **Synchronisation code / doc** : classe B (arbitrages explicites de Hermann, AR-2, AR-3, A-E2, Q1-1, Q5-2, Q5-3 et Q3-1, propagés aux documents dépendants) ; choix techniques de T1 à T3 : classe D ; aucun code.
- **Non corrigé / hors périmètre** : branche documentaire `docs/programmes-paliers-reconciliation-20261210` (D-673, D-674) non fusionnée ; décalage en inséré et marques manuelles à concevoir au plan du lot 1 ; branche de preuve R3 (`70fe956b`) non fusionnée ; rendu A-E2 fourni par D-673 [révision 4 : « en conception »] ; Q5-1 close par D-674 [révision 4 : « Q5-1 à Q5-3 »] ; Q5-2, Q5-3 et Q3-1 arbitrées le 11/12/2026 [révision 5 : « isolées »] pour les lots 5 et 3 ; R2-04 et R2-05 inscrits comme préalables, non développés ; Figma non modifié ; PR non fusionnée ; branches de preuve des revues (`bb47054f`, `af9b4412`) non fusionnées ; aucune migration lancée.
- **À vérifier sur appareil réel** : rien à ce stade, faute de code.
- **Tests** : aucun test applicable (plan et documentation).

## Performance / ressources

- Lectures ciblées, sans agent délégué. Durée et coût : NON VÉRIFIABLE.

## Fichiers modifiés, commit, état Git

- **Fichiers** : ce rapport ; `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md` ; `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md` ; `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md` ; `docs/KODJO-Programme-bornage-routines-2026-12-10.md` ; `docs/KODJO-Paliers-reconciliation-2026-12-10.md` (révision 2) ; révision 3 : ce rapport, registre (chapitre 07), `docs/Specifications-fonctionnelles/10 – Processus métier et règles métier transverses.md`, chapitre 13, calendrier ; révision 4 : ce rapport, puis, après l'arbitrage Q1-1, registre (chapitre 07) et calendrier ; révision 5 : ce rapport, puis, après les arbitrages Q5-2, Q5-3 et Q3-1, registre (chapitre 07), calendrier et réconciliation des paliers.
- **Commit et état Git** : voir le message de livraison.
